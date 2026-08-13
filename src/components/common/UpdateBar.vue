<script setup lang="ts">
import { ui } from '@/store'
const emit = defineEmits<{ update: [] }>()
</script>

<template>
  <transition name="fade">
    <div v-if="ui.updateAvailable" class="update-bar">
      <div class="ub-text">
        <strong>发现新版本</strong>
        <span>更新不会影响已保存的数据</span>
      </div>
      <div class="ub-actions">
        <button class="ub-later" @click="ui.updateAvailable = false">稍后</button>
        <button class="ub-now" @click="emit('update')">立即更新</button>
      </div>
    </div>
  </transition>
</template>

<style scoped>
.update-bar {
  position: fixed;
  top: calc(var(--safe-top) + 8px);
  left: 50%;
  transform: translateX(-50%);
  z-index: 95;
  width: calc(100% - 32px);
  max-width: 440px;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 14px;
  border-radius: 16px;
  background: var(--surface);
  box-shadow: var(--shadow-lg);
  border: 1px solid var(--brand-soft);
  animation: fadeUp 0.3s ease;
}
.ub-text {
  flex: 1;
  display: flex;
  flex-direction: column;
}
.ub-text strong {
  font-size: 14px;
}
.ub-text span {
  font-size: 11.5px;
  color: var(--muted);
}
.ub-actions {
  display: flex;
  gap: 6px;
  flex: none;
}
.ub-later {
  padding: 8px 12px;
  border-radius: 10px;
  font-size: 13px;
  color: var(--muted);
  font-weight: 600;
}
.ub-now {
  padding: 8px 14px;
  border-radius: 10px;
  font-size: 13px;
  font-weight: 700;
  color: #fff;
  background: var(--brand);
}
</style>
