import { createApp } from 'vue'
import App from './App.vue'
import router from './router'
import { bootstrap, appState } from './bootstrap'
import { setupPWA } from '../infrastructure/pwa/register'
import { setUpdatable } from '../store'
import '../styles/theme.css'

// Bootstrap is async (IndexedDB init); wrap in an IIFE to avoid top-level
// await so we keep broad ES2020 browser support for the PWA.
void (async () => {
  await bootstrap()

  let updateSW: (() => Promise<void>) | null = null
  updateSW = setupPWA({
    onNeedRefresh: () => setUpdatable(true),
    onOfflineReady: () => {}
  })

  const app = createApp(App)
  app.use(router)
  app.provide('updateSW', () => updateSW?.() ?? Promise.resolve())
  app.mount('#app')

  // Ensure the router knows onboarding state immediately.
  void appState.firstLaunchCompleted
})()
