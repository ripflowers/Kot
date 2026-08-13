<script setup lang="ts">
import { ref } from 'vue'
import type { MealEntry } from '@/domain/types'
import { formatKcal } from '@/utils/number'

const props = defineProps<{ entry: MealEntry }>()
const emit = defineEmits<{ select: [MealEntry]; delete: [MealEntry] }>()

const dragX = ref(0)
let startX = 0
let moved = false
const REVEAL = -76

function down(e: PointerEvent) {
  startX = e.clientX
  moved = false
  ;(e.target as HTMLElement).setPointerCapture?.(e.pointerId)
}
function move(e: PointerEvent) {
  const dx = e.clientX - startX
  if (Math.abs(dx) > 4) moved = true
  // only allow swiping left, and clamp
  dragX.value = Math.max(REVEAL, Math.min(0, dx))
}
function up() {
  if (Math.abs(dragX.value) > 40) dragX.value = REVEAL
  else dragX.value = 0
}
function tap() {
  if (!moved) emit('select', props.entry)
}
function onDelete() {
  emit('delete', props.entry)
  dragX.value = 0
}
</script>

<template>
  <div class="row-shell">
    <button class="row-del" @click="onDelete" aria-label="删除">删除</button>
    <div
      class="row-main"
      :style="{ transform: `translateX(${dragX}px)` }"
      @pointerdown="down"
      @pointermove="move"
      @pointerup="up"
      @pointercancel="up"
      @click="tap"
    >
      <div class="row-info">
        <div class="row-name">{{ entry.foodName }}</div>
        <div class="row-sub" v-if="entry.servingName || entry.quantity || entry.note">
          {{ entry.servingName || '' }}
          <span v-if="entry.quantity && entry.quantity > 1"> ×{{ entry.quantity }}</span>
          <span v-if="entry.note" class="row-note">· {{ entry.note }}</span>
        </div>
      </div>
      <div class="row-kcal mono">{{ formatKcal(entry.kcal) }} <small>kcal</small></div>
    </div>
  </div>
</template>

<style scoped>
.row-shell {
  position: relative;
  border-radius: 14px;
  overflow: hidden;
  background: var(--danger);
}
.row-del {
  position: absolute;
  right: 0;
  top: 0;
  bottom: 0;
  width: 76px;
  color: #fff;
  font-weight: 700;
  font-size: 14px;
}
.row-main {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 13px 14px;
  background: var(--surface);
  transition: transform 0.22s cubic-bezier(0.22, 1, 0.36, 1);
  touch-action: pan-y;
}
.row-info {
  min-width: 0;
}
.row-name {
  font-size: 15px;
  font-weight: 600;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.row-sub {
  font-size: 12.5px;
  color: var(--muted);
  margin-top: 2px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.row-note {
  color: var(--brand-strong);
}
.row-kcal {
  flex: none;
  font-size: 15px;
  font-weight: 700;
  color: var(--text-2);
}
.row-kcal small {
  font-size: 11px;
  color: var(--muted);
  font-weight: 500;
}
</style>
