<script setup lang="ts">
import { ui, removeToast } from '@/store'

function ico(type: string): string {
  return (
    {
      success: '✓',
      info: 'i',
      warn: '!',
      error: '×'
    }[type] ?? 'i'
  )
}
</script>

<template>
  <div class="toast-host">
    <transition-group name="toast">
      <div v-for="t in ui.toasts" :key="t.id" class="toast" :class="`toast--${t.type}`">
        <span class="toast-ico">{{ ico(t.type) }}</span>
        <span class="toast-text">{{ t.text }}</span>
        <button
          v-if="t.actionLabel"
          class="toast-action"
          @click="
            () => {
              t.onAction?.()
              removeToast(t.id)
            }
          "
        >
          {{ t.actionLabel }}
        </button>
      </div>
    </transition-group>
  </div>
</template>

<style scoped>
.toast-host {
  position: fixed;
  left: 50%;
  transform: translateX(-50%);
  bottom: calc(92px + var(--safe-bottom));
  width: calc(100% - 32px);
  max-width: 440px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  z-index: 200;
  pointer-events: none;
}
.toast {
  pointer-events: auto;
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 13px 16px;
  border-radius: 16px;
  background: var(--surface);
  box-shadow: var(--shadow);
  border: 1px solid var(--surface-3);
  font-size: 14px;
  font-weight: 500;
  animation: pop 0.3s cubic-bezier(0.22, 1, 0.36, 1);
}
.toast-ico {
  flex: none;
  width: 22px;
  height: 22px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  font-size: 13px;
  font-weight: 700;
  color: #fff;
}
.toast--success .toast-ico {
  background: var(--brand);
}
.toast--info .toast-ico {
  background: var(--info);
}
.toast--warn .toast-ico {
  background: var(--warn);
}
.toast--error .toast-ico {
  background: var(--danger);
}
.toast-text {
  flex: 1;
}
.toast-action {
  flex: none;
  color: var(--brand-strong);
  font-weight: 700;
  font-size: 14px;
}
</style>
