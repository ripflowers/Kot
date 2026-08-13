import { registerSW } from 'virtual:pwa-register'

/**
 * PWA registration using "prompt" strategy (spec section 46): we never force
 * a reload. When a new version is found we surface a prompt and let the user
 * choose. Their in-progress data entry is never interrupted.
 */
export function setupPWA(handlers: {
  onNeedRefresh?: () => void
  onOfflineReady?: () => void
}): () => Promise<void> {
  const updateSW = registerSW({
    onNeedRefresh() {
      handlers.onNeedRefresh?.()
    },
    onOfflineReady() {
      handlers.onOfflineReady?.()
    },
    onRegisteredSW() {},
    onRegisterError() {}
  })
  return updateSW
}
