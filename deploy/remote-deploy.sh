#!/usr/bin/env bash
set -Eeuo pipefail

ARTIFACT="${1:?usage: remote-deploy.sh <release.tar.gz> <git-sha>}"
RELEASE_ID="${2:?usage: remote-deploy.sh <release.tar.gz> <git-sha>}"
DOMAIN="${DEPLOY_DOMAIN:-kot.ningxx.com}"
WEB_ROOT="${WEB_ROOT:-/www/wwwroot/kot.ningxx.com}"
KEEP_RELEASES="${KEEP_RELEASES:-5}"
TIMESTAMP="$(date +%Y%m%d-%H%M%S)"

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

for command_name in tar grep awk find mv rm readlink curl flock sort dirname chmod date ln; do
  require_command "${command_name}"
done

[[ "${EUID}" -eq 0 ]] || fail "deployment must run as root"
[[ -f "${ARTIFACT}" ]] || fail "release artifact does not exist: ${ARTIFACT}"
[[ "${KEEP_RELEASES}" =~ ^[0-9]+$ && "${KEEP_RELEASES}" -ge 2 ]] || fail "KEEP_RELEASES must be an integer >= 2"
[[ "${WEB_ROOT}" == /* ]] || fail "WEB_ROOT must be an absolute path: ${WEB_ROOT}"
[[ "${WEB_ROOT}" != "/" ]] || fail "refusing to deploy into /"

RELEASE_ID="$(printf '%s' "${RELEASE_ID}" | tr -cd '0-9a-fA-F')"
[[ ${#RELEASE_ID} -ge 7 ]] || fail "invalid release id"

WEB_PARENT="$(dirname "${WEB_ROOT}")"
DEPLOY_BASE_DIR="${DEPLOY_BASE_DIR:-${WEB_PARENT}/.kot-deploy}"
RELEASES_DIR="${DEPLOY_BASE_DIR}/releases"
STAGING_DIR="${DEPLOY_BASE_DIR}/staging-${RELEASE_ID}-$$"
ARCHIVE_LIST="${DEPLOY_BASE_DIR}/archive-${RELEASE_ID}-$$.list"
HEALTH_FILE="${DEPLOY_BASE_DIR}/health-${RELEASE_ID}-$$.html"
LOCK_FILE="${DEPLOY_BASE_DIR}/deploy.lock"
PREVIOUS_RELEASE=""
PREVIOUS_SYMLINK_TARGET=""
PREVIOUS_MODE="none"
ACTIVATED=0
SUCCESS=0

mkdir -p "${WEB_PARENT}" "${RELEASES_DIR}"
exec 9>"${LOCK_FILE}"
flock 9

rollback() {
  local exit_code=$?
  trap - EXIT INT TERM

  rm -rf "${STAGING_DIR}" 2>/dev/null || true
  rm -f "${ARCHIVE_LIST}" "${HEALTH_FILE}" "${ARTIFACT}" 2>/dev/null || true

  if [[ "${SUCCESS}" -ne 1 && "${ACTIVATED}" -eq 1 ]]; then
    log "deployment failed; restoring previous web root"
    rm -rf "${WEB_ROOT}" 2>/dev/null || true

    case "${PREVIOUS_MODE}" in
      directory)
        if [[ -n "${PREVIOUS_RELEASE}" && -d "${PREVIOUS_RELEASE}" ]]; then
          mv "${PREVIOUS_RELEASE}" "${WEB_ROOT}" || true
        fi
        ;;
      symlink)
        if [[ -n "${PREVIOUS_SYMLINK_TARGET}" && -d "${PREVIOUS_SYMLINK_TARGET}" ]]; then
          ln -s "${PREVIOUS_SYMLINK_TARGET}" "${WEB_ROOT}" || true
        fi
        ;;
      none)
        ;;
    esac
  fi

  exit "${exit_code}"
}
trap rollback EXIT
trap 'exit 130' INT
trap 'exit 143' TERM

prune_releases() {
  local -a release_dirs=()
  local i

  mapfile -t release_dirs < <(
    find "${RELEASES_DIR}" -mindepth 1 -maxdepth 1 -type d \
      -printf '%T@ %p\n' | sort -nr | awk '{$1=""; sub(/^ /, ""); print}'
  )

  for ((i=KEEP_RELEASES; i<${#release_dirs[@]}; i++)); do
    rm -rf "${release_dirs[$i]}"
  done
}

health_check() {
  rm -f "${HEALTH_FILE}"

  if curl -kfsS --max-time 12 \
      --resolve "${DOMAIN}:443:127.0.0.1" \
      "https://${DOMAIN}/" \
      -o "${HEALTH_FILE}" \
      && grep -qi '<html' "${HEALTH_FILE}"; then
    return 0
  fi

  rm -f "${HEALTH_FILE}"
  curl -fsS --max-time 12 \
    -H "Host: ${DOMAIN}" \
    "http://127.0.0.1/" \
    -o "${HEALTH_FILE}" \
    && grep -qi '<html' "${HEALTH_FILE}"
}

log "domain: ${DOMAIN}"
log "fixed nginx root: ${WEB_ROOT}"
log "release backups: ${RELEASES_DIR}"

# Read the archive list once. Avoid tar|grep under pipefail because grep can
# close the pipe early and make tar report a false broken-pipe failure.
tar -tzf "${ARTIFACT}" > "${ARCHIVE_LIST}"
if grep -Eq '^/|(^|/)\.\.(/|$)' "${ARCHIVE_LIST}"; then
  fail "release archive contains an unsafe path"
fi

rm -rf "${STAGING_DIR}"
mkdir -p "${STAGING_DIR}"
tar -xzf "${ARTIFACT}" -C "${STAGING_DIR}"

[[ -f "${STAGING_DIR}/index.html" ]] || fail "release does not contain index.html"
[[ -f "${STAGING_DIR}/manifest.webmanifest" ]] || fail "release does not contain manifest.webmanifest"
[[ -f "${STAGING_DIR}/sw.js" ]] || fail "release does not contain sw.js"

# Nginx only needs read/execute access to the static production tree.
chmod -R a+rX "${STAGING_DIR}"

if [[ -L "${WEB_ROOT}" ]]; then
  PREVIOUS_MODE="symlink"
  PREVIOUS_SYMLINK_TARGET="$(readlink -f "${WEB_ROOT}")"
  [[ -d "${PREVIOUS_SYMLINK_TARGET}" ]] || fail "existing web-root symlink target is missing: ${PREVIOUS_SYMLINK_TARGET}"
  log "replacing legacy web-root symlink with a real directory"
  rm -f "${WEB_ROOT}"
elif [[ -d "${WEB_ROOT}" ]]; then
  PREVIOUS_MODE="directory"
  PREVIOUS_RELEASE="${RELEASES_DIR}/previous-${TIMESTAMP}-${RELEASE_ID:0:12}"
  [[ ! -e "${PREVIOUS_RELEASE}" ]] || fail "backup path already exists: ${PREVIOUS_RELEASE}"
  log "backing up current web root -> ${PREVIOUS_RELEASE}"
  mv "${WEB_ROOT}" "${PREVIOUS_RELEASE}"
elif [[ -e "${WEB_ROOT}" ]]; then
  fail "web root exists but is not a directory or symlink: ${WEB_ROOT}"
fi

log "installing compiled dist directly into ${WEB_ROOT}"
mv "${STAGING_DIR}" "${WEB_ROOT}"
ACTIVATED=1

if ! health_check; then
  fail "health check failed for ${DOMAIN}"
fi

[[ -f "${WEB_ROOT}/index.html" ]] || fail "active web root lost index.html"
[[ ! -L "${WEB_ROOT}" ]] || fail "active web root must be a real directory, not a symlink"

SUCCESS=1
ACTIVATED=0
rm -f "${ARCHIVE_LIST}" "${HEALTH_FILE}" "${ARTIFACT}"
prune_releases || log "warning: old-release pruning failed; active deployment remains healthy"

log "deployment successful"
log "active release: ${RELEASE_ID}"
log "compiled files installed at: ${WEB_ROOT}"
