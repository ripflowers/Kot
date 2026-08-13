#!/usr/bin/env bash
set -Eeuo pipefail

ARTIFACT="${1:?usage: remote-deploy.sh <release.tar.gz> <git-sha>}"
RELEASE_ID="${2:?usage: remote-deploy.sh <release.tar.gz> <git-sha>}"
DOMAIN="${DEPLOY_DOMAIN:-kot.ningxx.com}"
KEEP_RELEASES="${KEEP_RELEASES:-5}"

log() {
  printf '[kot-deploy] %s\n' "$*" >&2
}

fail() {
  log "ERROR: $*"
  return 1
}

require_command() {
  command -v "$1" >/dev/null 2>&1 || fail "required command not found: $1"
}

for command_name in tar grep awk find ln mv rm readlink curl flock sort head dirname basename; do
  require_command "${command_name}"
done

[[ "${EUID}" -eq 0 ]] || fail "deployment must run as root"
[[ -f "${ARTIFACT}" ]] || fail "release artifact does not exist: ${ARTIFACT}"
[[ "${KEEP_RELEASES}" =~ ^[0-9]+$ && "${KEEP_RELEASES}" -ge 2 ]] || fail "KEEP_RELEASES must be an integer >= 2"

RELEASE_ID="$(printf '%s' "${RELEASE_ID}" | tr -cd '0-9a-fA-F')"
[[ ${#RELEASE_ID} -ge 7 ]] || fail "invalid release id"

find_nginx_config() {
  local escaped_domain
  escaped_domain="${DOMAIN//./\\.}"

  grep -RIlE \
    --include='*.conf' \
    "server_name[[:space:]]+[^;]*${escaped_domain}([^[:alnum:]_.-]|;|$)" \
    /www/server/panel/vhost/nginx \
    /etc/nginx \
    /usr/local/nginx/conf \
    /www/server/nginx/conf \
    2>/dev/null | head -n 1 || true
}

extract_web_root() {
  local config_file="$1"
  awk '
    /^[[:space:]]*#/ { next }
    $1 == "root" {
      value=$2
      gsub(/;/, "", value)
      print value
      exit
    }
  ' "${config_file}"
}

NGINX_CONFIG="$(find_nginx_config)"
[[ -n "${NGINX_CONFIG}" ]] || fail "cannot find an nginx config containing server_name ${DOMAIN}"

WEB_ROOT="$(extract_web_root "${NGINX_CONFIG}")"
if [[ -z "${WEB_ROOT}" ]]; then
  if grep -Eq '^[[:space:]]*proxy_pass[[:space:]]+' "${NGINX_CONFIG}"; then
    fail "${DOMAIN} is configured with proxy_pass, but Kot is a static PWA. Configure this vhost with a static root first. Config: ${NGINX_CONFIG}"
  fi
  fail "cannot find nginx root directive in ${NGINX_CONFIG}"
fi

[[ "${WEB_ROOT}" == /* ]] || fail "nginx root must be an absolute path: ${WEB_ROOT}"
[[ "${WEB_ROOT}" != "/" ]] || fail "refusing to use / as nginx root"

WEB_PARENT="$(dirname "${WEB_ROOT}")"
DEPLOY_BASE_DIR="${DEPLOY_BASE_DIR:-${WEB_PARENT}/.kot-deploy}"
RELEASES_DIR="${DEPLOY_BASE_DIR}/releases"
NEW_RELEASE="${RELEASES_DIR}/${RELEASE_ID}"
STAGING_RELEASE="${RELEASES_DIR}/.staging-${RELEASE_ID}-$$"
LOCK_FILE="${DEPLOY_BASE_DIR}/deploy.lock"
PREVIOUS_TARGET=""
LEGACY_RELEASE=""
SWITCHED=0
SUCCESS=0

mkdir -p "${RELEASES_DIR}"
exec 9>"${LOCK_FILE}"
flock 9

switch_web_root() {
  local target="$1"
  local next_link="${WEB_ROOT}.next.$$"
  rm -f "${next_link}"
  ln -s "${target}" "${next_link}"
  mv -Tf "${next_link}" "${WEB_ROOT}"
}

rollback() {
  local exit_code=$?
  trap - EXIT INT TERM

  rm -rf "${STAGING_RELEASE}" 2>/dev/null || true
  rm -f "${ARTIFACT}" 2>/dev/null || true

  if [[ "${SUCCESS}" -ne 1 && "${SWITCHED}" -eq 1 ]]; then
    log "deployment failed; restoring previous web root"
    if [[ -n "${PREVIOUS_TARGET}" && -d "${PREVIOUS_TARGET}" ]]; then
      switch_web_root "${PREVIOUS_TARGET}" || true
    fi
  fi

  exit "${exit_code}"
}
trap rollback EXIT
trap 'exit 130' INT
trap 'exit 143' TERM

prune_releases() {
  local current_target
  local -a release_dirs=()
  local kept=0
  local dir

  current_target="$(readlink -f "${WEB_ROOT}" 2>/dev/null || true)"
  mapfile -t release_dirs < <(
    find "${RELEASES_DIR}" -mindepth 1 -maxdepth 1 -type d ! -name '.staging-*' \
      -printf '%T@ %p\n' | sort -nr | awk '{$1=""; sub(/^ /, ""); print}'
  )

  for dir in "${release_dirs[@]}"; do
    if [[ "${dir}" == "${current_target}" || "${dir}" == "${PREVIOUS_TARGET}" ]]; then
      kept=$((kept + 1))
      continue
    fi
    if [[ "${kept}" -lt "${KEEP_RELEASES}" ]]; then
      kept=$((kept + 1))
    else
      rm -rf "${dir}"
    fi
  done
}

health_check() {
  # Prefer the real HTTPS vhost while resolving it locally, so DNS propagation is irrelevant.
  if curl -kfsS --max-time 12 --resolve "${DOMAIN}:443:127.0.0.1" "https://${DOMAIN}/" | grep -qi '<html'; then
    return 0
  fi

  # Allow HTTP-only vhosts as a fallback.
  curl -fsS --max-time 12 -H "Host: ${DOMAIN}" "http://127.0.0.1/" | grep -qi '<html'
}

log "nginx config: ${NGINX_CONFIG}"
log "nginx root: ${WEB_ROOT}"
log "release store: ${RELEASES_DIR}"

if [[ -L "${WEB_ROOT}" ]]; then
  PREVIOUS_TARGET="$(readlink -f "${WEB_ROOT}")"
  [[ -d "${PREVIOUS_TARGET}" ]] || fail "current web-root symlink target is missing: ${PREVIOUS_TARGET}"

  if [[ "${PREVIOUS_TARGET}" == "${NEW_RELEASE}" ]]; then
    log "release ${RELEASE_ID} is already active; nothing to deploy"
    SUCCESS=1
    exit 0
  fi
elif [[ -e "${WEB_ROOT}" && ! -d "${WEB_ROOT}" ]]; then
  fail "nginx root exists but is not a directory or symlink: ${WEB_ROOT}"
fi

if tar -tzf "${ARTIFACT}" | grep -Eq '^/|(^|/)\.\.(/|$)'; then
  fail "release archive contains an unsafe path"
fi

rm -rf "${STAGING_RELEASE}"
mkdir -p "${STAGING_RELEASE}"
tar -xzf "${ARTIFACT}" -C "${STAGING_RELEASE}"

[[ -f "${STAGING_RELEASE}/index.html" ]] || fail "release does not contain index.html"
[[ -f "${STAGING_RELEASE}/manifest.webmanifest" ]] || fail "release does not contain manifest.webmanifest"
[[ -f "${STAGING_RELEASE}/sw.js" ]] || fail "release does not contain sw.js"

rm -rf "${NEW_RELEASE}"
mv "${STAGING_RELEASE}" "${NEW_RELEASE}"

if [[ ! -L "${WEB_ROOT}" ]]; then
  if [[ -d "${WEB_ROOT}" ]]; then
    LEGACY_RELEASE="${RELEASES_DIR}/legacy-$(date +%Y%m%d-%H%M%S)"
    [[ ! -e "${LEGACY_RELEASE}" ]] || fail "legacy release path already exists: ${LEGACY_RELEASE}"
    log "preserving existing nginx root as ${LEGACY_RELEASE}"
    mv "${WEB_ROOT}" "${LEGACY_RELEASE}"
    PREVIOUS_TARGET="${LEGACY_RELEASE}"
  fi
fi

log "activating release ${RELEASE_ID}"
switch_web_root "${NEW_RELEASE}"
SWITCHED=1

if ! health_check; then
  fail "health check failed for ${DOMAIN}"
fi

ACTIVE_TARGET="$(readlink -f "${WEB_ROOT}")"
[[ "${ACTIVE_TARGET}" == "${NEW_RELEASE}" ]] || fail "active nginx root does not point to the new release"

SUCCESS=1
SWITCHED=0
rm -f "${ARTIFACT}"
prune_releases || log "warning: old-release pruning failed; active deployment remains healthy"

log "deployment successful"
log "domain: ${DOMAIN}"
log "active release: ${RELEASE_ID}"
log "web root: ${WEB_ROOT} -> ${ACTIVE_TARGET}"
