<script setup lang="ts">
defineProps<{ title: string; desc?: string; emoji?: string }>()
</script>

<template>
  <div class="empty">
    <div class="empty-emoji" v-if="emoji">{{ emoji }}</div>
    <div class="empty-title">{{ title }}</div>
    <div class="empty-desc" v-if="desc">{{ desc }}</div>
    <slot />
  </div>
</template>

<style scoped>
.empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  padding: 36px 20px;
  color: var(--muted);
}
.empty-emoji {
  font-size: 40px;
  margin-bottom: 10px;
  animation: floatY 3s ease-in-out infinite;
}
.empty-title {
  font-size: 16px;
  font-weight: 700;
  color: var(--text-2);
}
.empty-desc {
  font-size: 13.5px;
  margin-top: 6px;
  max-width: 260px;
  line-height: 1.6;
}
</style>
