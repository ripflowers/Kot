<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import type { Food } from '@/domain/types'
import { formatKcal, roundToNearest10 } from '@/utils/number'

const props = defineProps<{ food: Food }>()
const emit = defineEmits<{
  add: [payload: { servingName?: string; grams?: number; kcal: number; quantity: number }]
  cancel: []
}>()

type Mode = number | 'custom'
const mode = ref<Mode>(props.food.servings.length ? 0 : 'custom')
const customGrams = ref(props.food.kcalPer100g ? 100 : 100)
const quantity = ref(1)

watch(
  () => props.food.id,
  () => {
    mode.value = props.food.servings.length ? 0 : 'custom'
    customGrams.value = 100
    quantity.value = 1
  }
)

const kcal = computed(() => {
  if (mode.value === 'custom') {
    const per100 = props.food.kcalPer100g ?? 0
    return roundToNearest10((per100 * customGrams.value) / 100) * quantity.value
  }
  const s = props.food.servings[mode.value]
  return s.kcal * quantity.value
})

function pick(m: Mode) {
  mode.value = m
}
function dec() {
  if (quantity.value > 1) quantity.value--
}
function inc() {
  quantity.value++
}
function confirm() {
  if (mode.value === 'custom') {
    emit('add', { grams: customGrams.value, kcal: kcal.value, quantity: quantity.value })
  } else {
    const s = props.food.servings[mode.value]
    emit('add', { servingName: s.name, grams: s.grams, kcal: kcal.value, quantity: quantity.value })
  }
}
</script>

<template>
  <div class="sel">
    <div class="sel-food">{{ food.name }}</div>
    <div class="sel-per" v-if="food.kcalPer100g != null">
      每 100g · {{ formatKcal(food.kcalPer100g) }} kcal
    </div>

    <div class="sel-list">
      <button
        v-for="(s, i) in food.servings"
        :key="s.id"
        class="sel-opt"
        :class="{ 'sel-opt--on': mode === i }"
        @click="pick(i)"
      >
        <span class="sel-radio"></span>
        <span class="sel-opt-name">{{ s.name }}</span>
        <span class="sel-opt-kcal mono">{{ formatKcal(s.kcal) }} kcal</span>
      </button>
      <button
        v-if="food.kcalPer100g != null"
        class="sel-opt"
        :class="{ 'sel-opt--on': mode === 'custom' }"
        @click="pick('custom')"
      >
        <span class="sel-radio"></span>
        <span class="sel-opt-name">自定义重量</span>
        <span class="sel-opt-kcal" v-if="mode === 'custom'">
          <input
            class="grams-input"
            type="number"
            inputmode="decimal"
            v-model.number="customGrams"
            @click.stop
          />
          g
        </span>
      </button>
    </div>

    <div class="sel-qty">
      <span class="label" style="margin: 0">数量</span>
      <div class="stepper">
        <button @click="dec">−</button>
        <span class="stepper-val mono">{{ quantity }}</span>
        <button @click="inc">＋</button>
      </div>
    </div>

    <div class="sel-foot">
      <button class="btn btn--ghost" @click="emit('cancel')">取消</button>
      <button class="btn btn--primary" @click="confirm">
        添加 · {{ formatKcal(kcal) }} kcal
      </button>
    </div>
  </div>
</template>

<style scoped>
.sel-food {
  font-size: 20px;
  font-weight: 800;
}
.sel-per {
  font-size: 13px;
  color: var(--muted);
  margin-top: 2px;
}
.sel-list {
  margin: 16px 0;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.sel-opt {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 14px 16px;
  border-radius: 14px;
  background: var(--surface-2);
  border: 1.5px solid transparent;
  transition: all 0.18s ease;
}
.sel-opt--on {
  border-color: var(--brand);
  background: var(--brand-soft);
}
.sel-radio {
  width: 18px;
  height: 18px;
  border-radius: 50%;
  border: 2px solid var(--faint);
  flex: none;
  transition: all 0.18s ease;
}
.sel-opt--on .sel-radio {
  border-color: var(--brand);
  background: radial-gradient(circle, var(--brand) 0 40%, transparent 45%);
}
.sel-opt-name {
  font-weight: 600;
  font-size: 15px;
}
.sel-opt-kcal {
  margin-left: auto;
  color: var(--muted);
  font-size: 13.5px;
  display: flex;
  align-items: center;
  gap: 2px;
}
.grams-input {
  width: 56px;
  padding: 6px 8px;
  border-radius: 8px;
  border: 1.5px solid var(--surface-3);
  background: var(--surface);
  text-align: center;
}
.sel-qty {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 18px;
}
.stepper {
  display: flex;
  align-items: center;
  gap: 6px;
}
.stepper button {
  width: 38px;
  height: 38px;
  border-radius: 12px;
  background: var(--surface-2);
  font-size: 22px;
  color: var(--text);
}
.stepper-val {
  min-width: 36px;
  text-align: center;
  font-size: 18px;
  font-weight: 700;
}
.sel-foot {
  display: flex;
  gap: 12px;
}
.sel-foot .btn {
  flex: 1;
}
</style>
