import { reactive } from 'vue'
import { initializeApp } from '@/application/use-cases/profile'

/**
 * App-level bootstrap state. Set once on cold start, then updated when the
 * user finishes onboarding within the session.
 */
export const appState = reactive({
  firstLaunchCompleted: false,
  ready: false
})

export async function bootstrap(): Promise<void> {
  const res = await initializeApp()
  appState.firstLaunchCompleted = res.firstLaunchCompleted
  appState.ready = true
}
