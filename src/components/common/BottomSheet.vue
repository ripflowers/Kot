<script setup lang="ts">
defineProps<{ open: boolean; title?: string; swipeClose?: boolean }>()
const emit = defineEmits<{ close: [] }>()

function onBackdrop() {
  emit('close')
}
</script>

<template>
  <transition name="slide-up">
    <div v-if="open" class="sheet-root">
      <div class="sheet-backdrop" @click="onBackdrop"></div>
      <div class="sheet" role="dialog" aria-modal="true">
        <div class="sheet-grab" v-if="swipeClose !== false"></div>
        <header v-if="title || $slots.header" class="sheet-head">
          <slot name="header">
            <h3>{{ title }}</h3>
            <button class="sheet-close" @click="emit('close')" aria-label="关闭">×</button>
          </slot>
        </header>
        <div class="sheet-body">
          <slot />
        </div>
        <footer v-if="$slots.footer" class="sheet-foot">
          <slot name="footer" />
        </footer>
      </div>
    </div>
  </transition>
</template>

<style scoped>
.sheet-root {
  position: fixed;
  inset: 0;
  z-index: 120;
  display: flex;
  align-items: flex-end;
  justify-content: center;
}
.sheet-backdrop {
  position: absolute;
  inset: 0;
  background: rgba(10, 22, 18, 0.42);
  backdrop-filter: blur(2px);
}
.sheet {
  position: relative;
  width: 100%;
  max-width: 480px;
  background: var(--surface);
  border-radius: var(--radius-xl) var(--radius-xl) 0 0;
  box-shadow: var(--shadow-lg);
  padding: 8px 20px calc(20px + var(--safe-bottom));
  max-height: 88vh;
  display: flex;
  flex-direction: column;
  animation: pop 0.3s cubic-bezier(0.22, 1, 0.36, 1);
}
.sheet-grab {
  width: 40px;
  height: 5px;
  border-radius: 999px;
  background: var(--surface-3);
  margin: 6px auto 4px;
}
.sheet-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 0 12px;
}
.sheet-head h3 {
  font-size: 19px;
}
.sheet-close {
  width: 34px;
  height: 34px;
  border-radius: 50%;
  background: var(--surface-2);
  font-size: 22px;
  line-height: 1;
  color: var(--muted);
}
.sheet-body {
  overflow-y: auto;
  -webkit-overflow-scrolling: touch;
  padding-bottom: 8px;
}
.sheet-foot {
  padding-top: 12px;
}
</style>
