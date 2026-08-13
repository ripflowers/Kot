<script setup lang="ts">
import { ui } from '@/store'
</script>

<template>
  <transition name="fade">
    <div v-if="ui.offline" class="offline-bar">
      <span class="offline-dot"></span>
      离线模式 · 核心功能可正常使用
    </div>
  </transition>
</template>

<style scoped>
.offline-bar {
  position: fixed;
  top: var(--safe-top);
  left: 50%;
  transform: translateX(-50%);
  z-index: 90;
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 8px;
  padding: 7px 14px;
  border-radius: 999px;
  background: rgba(20, 30, 26, 0.86);
  color: #fff;
  font-size: 12.5px;
  font-weight: 600;
  backdrop-filter: blur(8px);
  box-shadow: var(--shadow);
}
.offline-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--warn);
  box-shadow: 0 0 0 3px rgba(233, 162, 59, 0.3);
}
</style>
