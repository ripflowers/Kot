<script setup lang="ts">
import type { Food } from '@/domain/types'
import { formatKcal } from '@/utils/number'

const props = defineProps<{ food: Food; index?: number }>()
const emit = defineEmits<{ quick: [Food]; open: [Food] }>()

const subtitle = (() => {
  if (props.food.servings.length) {
    const s = props.food.servings[0]
    return `${formatKcal(s.kcal)} kcal / ${s.name}`
  }
  if (props.food.kcalPer100g != null) return `${formatKcal(props.food.kcalPer100g)} kcal / 100g`
  return '自定义热量'
})()
</script>

<template>
  <div class="food-row" :style="{ animationDelay: (index ?? 0) * 28 + 'ms' }">
    <button class="food-main" @click="emit('open', food)">
      <span class="food-name">{{ food.name }}</span>
      <span v-if="food.favorite" class="food-fav" aria-label="收藏">★</span>
      <span class="food-sub">{{ subtitle }}</span>
    </button>
    <button class="food-add" @click="emit('quick', food)" aria-label="快速添加">＋</button>
  </div>
</template>

<style scoped>
.food-row {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 12px 4px;
  border-bottom: 1px solid var(--surface-2);
  animation: fadeUp 0.3s ease both;
}
.food-main {
  flex: 1;
  display: flex;
  align-items: baseline;
  gap: 8px;
  min-width: 0;
  text-align: left;
}
.food-name {
  font-size: 15.5px;
  font-weight: 600;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.food-fav {
  color: var(--warn);
  font-size: 13px;
  flex: none;
}
.food-sub {
  font-size: 12.5px;
  color: var(--muted);
  flex: none;
}
.food-add {
  flex: none;
  width: 36px;
  height: 36px;
  border-radius: 50%;
  background: var(--brand-soft);
  color: var(--brand-strong);
  font-size: 22px;
  line-height: 1;
  display: grid;
  place-items: center;
  transition: transform 0.15s ease;
}
.food-add:active {
  transform: scale(0.9);
}
</style>
