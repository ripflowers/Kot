<script setup lang="ts">
import { computed } from 'vue'
import type { MealEntry, MealType } from '@/domain/types'
import { MEAL_LABELS } from '@/utils/date'
import { formatKcal } from '@/utils/number'
import MealEntryRow from './MealEntryRow.vue'

const props = defineProps<{
  mealType: MealType
  entries: MealEntry[]
}>()
const emit = defineEmits<{
  add: [MealType]
  select: [MealEntry]
  delete: [MealEntry]
}>()

const total = computed(() => props.entries.reduce((s, e) => s + e.kcal, 0))
const accent = computed(() => `var(--meal-${props.mealType})`)
</script>

<template>
  <section class="meal-card">
    <header class="meal-head" @click="emit('add', mealType)">
      <span class="meal-dot" :style="{ background: accent }"></span>
      <h3 class="meal-title">{{ MEAL_LABELS[mealType] }}</h3>
      <span class="meal-total mono" :class="{ 'meal-total--empty': total === 0 }">
        {{ total === 0 ? '尚未记录' : formatKcal(total) + ' kcal' }}
      </span>
      <span class="meal-add" aria-label="添加">＋</span>
    </header>

    <div class="meal-list">
      <transition-group name="list" tag="div">
        <MealEntryRow
          v-for="e in entries"
          :key="e.id"
          :entry="e"
          @select="emit('select', $event)"
          @delete="emit('delete', $event)"
        />
      </transition-group>
      <button v-if="total === 0" class="meal-empty-add" @click="emit('add', mealType)">
        添加{{ MEAL_LABELS[mealType] }}
      </button>
    </div>
  </section>
</template>

<style scoped>
.meal-card {
  background: var(--surface);
  border-radius: var(--radius);
  box-shadow: var(--shadow-sm);
  padding: 6px 16px 14px;
  margin-bottom: 14px;
}
.meal-head {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 0;
  cursor: pointer;
}
.meal-dot {
  width: 9px;
  height: 9px;
  border-radius: 50%;
  flex: none;
}
.meal-title {
  font-size: 16px;
  font-weight: 700;
}
.meal-total {
  margin-left: auto;
  font-size: 15px;
  font-weight: 700;
  color: var(--text-2);
}
.meal-total--empty {
  color: var(--faint);
  font-weight: 600;
  font-size: 13px;
}
.meal-add {
  width: 30px;
  height: 30px;
  border-radius: 50%;
  background: var(--brand-soft);
  color: var(--brand-strong);
  font-size: 20px;
  line-height: 1;
  display: grid;
  place-items: center;
  flex: none;
}
.meal-list {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.meal-list :deep(.row-shell) {
  margin-bottom: 2px;
}
.meal-empty-add {
  width: 100%;
  text-align: left;
  padding: 10px 4px;
  color: var(--brand-strong);
  font-weight: 600;
  font-size: 14px;
}
</style>
