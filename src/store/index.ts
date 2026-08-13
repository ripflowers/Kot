import { reactive } from 'vue'
import { todayString } from '@/utils/date'

/**
 * Lightweight UI state store. Per spec section 40, persistent state lives in
 * IndexedDB and is loaded on demand; this store only holds ephemeral UI state
 * (current viewed date, toasts, refresh signal, connectivity, PWA update).
 * We deliberately do NOT use Pinia.
 */

export type ToastType = 'success' | 'info' | 'warn' | 'error'

export interface ToastItem {
  id: number
  text: string
  type: ToastType
  actionLabel?: string
  onAction?: () => void
}

interface UiState {
  currentDate: string
  toasts: ToastItem[]
  updateAvailable: boolean
  offline: boolean
}

export const ui = reactive<UiState>({
  currentDate: todayString(),
  toasts: [],
  updateAvailable: false,
  offline: typeof navigator !== 'undefined' ? !navigator.onLine : false
})

let toastSeq = 0

export function setCurrentDate(d: string): void {
  ui.currentDate = d
}

export function addToast(
  text: string,
  opts: { type?: ToastType; duration?: number; actionLabel?: string; onAction?: () => void } = {}
): number {
  const id = ++toastSeq
  const item: ToastItem = {
    id,
    text,
    type: opts.type ?? 'success',
    actionLabel: opts.actionLabel,
    onAction: opts.onAction
  }
  ui.toasts.push(item)
  if (opts.duration !== 0) {
    window.setTimeout(() => removeToast(id), opts.duration ?? 2600)
  }
  return id
}

export function removeToast(id: number): void {
  const i = ui.toasts.findIndex((t) => t.id === id)
  if (i >= 0) ui.toasts.splice(i, 1)
}

export function setUpdatable(v: boolean): void {
  ui.updateAvailable = v
}

// Data refresh bus: pages subscribe to dataBus.tick to reload after mutations.
export const dataBus = reactive({ tick: 0 })
export function refreshData(): void {
  dataBus.tick++
}

// Connectivity
if (typeof window !== 'undefined') {
  window.addEventListener('online', () => (ui.offline = false))
  window.addEventListener('offline', () => (ui.offline = true))
}
