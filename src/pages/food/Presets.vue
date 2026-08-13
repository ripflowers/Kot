<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import BottomSheet from '@/components/common/BottomSheet.vue'
import { getAllPresets, createMealPreset, deleteMealPreset } from '@/application/use-cases/preset'
import { addMealEntry } from '@/application/use-cases/meal'
import { mealEntryRepo } from '@/infrastructure/db/repositories'
import type { MealEntry, MealPreset, MealType } from '@/domain/types'
import { MEAL_LABELS, MEAL_ORDER, todayString, suggestedMealType } from '@/utils/date'
import { formatKcal } from '@/utils/number'
import { refreshData, addToast, dataBus } from '@/store'

const router = useRouter()
const presets = ref<MealPreset[]>([])

const todayMeals = ref<Record<MealType, MealEntry[]>>({
  breakfast: [],
  lunch: [],
  dinner: [],
  snack: []
})

const createOpen = ref(false)
const newName = ref('')
const pickMeal = ref<MealType | null>(null)

async function load() {
  const [p, entries] = await Promise.all([
    getAllPresets(),
    mealEntryRepo.findByDate(todayString())
  ])
  presets.value = p
  const grouped: Record<MealType, MealEntry[]> = { breakfast: [], lunch: [], dinner: [], snack: [] }
  for (const e of entries) grouped[e.mealType].push(e)
  todayMeals.value = grouped
}
onMounted(load)
watch(() => dataBus.tick, load)

const mealChoices = computed(() =>
  MEAL_ORDER.filter((m) => todayMeals.value[m].length > 0)
)

async function applyPreset(p: MealPreset) {
  const meal = p.defaultMealType ?? (todayString() === todayString() ? suggestedMealType() : 'lunch')
  for (const it of p.items) {
    await addMealEntry({
      date: todayString(),
      mealType: meal,
      entryType: 'food',
      foodId: it.foodId,
      foodName: it.foodName,
      servingName: it.servingName,
      grams: it.grams,
      quantity: it.quantity,
      kcal: it.kcal
    })
  }
  const total = p.items.reduce((s, i) => s + i.kcal, 0)
  refreshData()
  addToast(`已添加组合 · ${formatKcal(total)} kcal`, { type: 'success' })
}

async function removePreset(id: string) {
  await deleteMealPreset(id)
  refreshData()
}

function openCreate() {
  newName.value = ''
  pickMeal.value = mealChoices.value[0] ?? null
  createOpen.value = true
}

async function createFromMeal() {
  if (!pickMeal.value) return
  const entries = todayMeals.value[pickMeal.value]
  const items = entries.map((e) => ({
    foodId: e.foodId,
    foodName: e.foodName,
    servingName: e.servingName,
    grams: e.grams,
    quantity: e.quantity,
    kcal: e.kcal
  }))
  const name = newName.value.trim() || `${MEAL_LABELS[pickMeal.value]}组合`
  await createMealPreset({ name, defaultMealType: pickMeal.value, items })
  createOpen.value = false
  refreshData()
  addToast('已保存组合餐', { type: 'success' })
}
</script>

<template>
  <div class="page presets">
    <header class="pr-head">
      <button class="back" @click="router.back()">‹</button>
      <h2>组合餐</h2>
      <button class="add-btn" :disabled="!mealChoices.length" @click="openCreate">＋</button>
    </header>
    <p class="hint">把常吃的搭配存成组合，下次一键添加，进一步降低记录成本。</p>

    <div class="list">
      <div v-for="(p, i) in presets" :key="p.id" class="preset-card" :style="{ animationDelay: i * 0.05 + 's' }">
        <div class="preset-info">
          <div class="preset-name">{{ p.name }}</div>
          <div class="preset-items">{{ p.items.map((i) => i.foodName).join('、') }}</div>
          <div class="preset-kcal mono">{{ formatKcal(p.items.reduce((s, i) => s + i.kcal, 0)) }} kcal</div>
        </div>
        <div class="preset-actions">
          <button class="preset-del" @click="removePreset(p.id)">删除</button>
          <button class="preset-add" @click="applyPreset(p)">一键添加</button>
        </div>
      </div>

      <div v-if="!presets.length" class="empty-note">
        还没有组合餐。先记一餐，再点右上角 ＋ 把它存成组合。
      </div>
    </div>

    <BottomSheet :open="createOpen" title="保存为组合餐" @close="createOpen = false">
      <div class="cr">
        <div class="field-block" v-if="mealChoices.length">
          <label class="label">从今天的哪一餐</label>
          <div class="chip-row">
            <button
              v-for="m in mealChoices"
              :key="m"
              class="chip"
              :class="{ 'chip--active': pickMeal === m }"
              @click="pickMeal = m"
            >
              {{ MEAL_LABELS[m] }}
            </button>
          </div>
        </div>
        <div class="field-block">
          <label class="label">组合名称</label>
          <input class="field" type="text" v-model="newName" placeholder="如：工作日早餐" />
        </div>
        <p v-if="!mealChoices.length" class="empty-note">今天还没有任何一餐记录，先去记一餐吧。</p>
      </div>
      <template #footer>
        <button class="btn btn--primary btn--block btn--lg" :disabled="!pickMeal" @click="createFromMeal">
          保存
        </button>
      </template>
    </BottomSheet>
  </div>
</template>

<style scoped>
.presets {
  padding-top: calc(14px + var(--safe-top));
}
.pr-head {
  display: flex;
  align-items: center;
  margin-bottom: 6px;
}
.back {
  font-size: 26px;
  color: var(--text-2);
  width: 34px;
}
.pr-head h2 {
  font-size: 22px;
  flex: 1;
}
.add-btn {
  width: 38px;
  height: 38px;
  border-radius: 50%;
  background: var(--brand);
  color: #fff;
  font-size: 24px;
  line-height: 1;
}
.add-btn:disabled {
  opacity: 0.4;
}
.hint {
  font-size: 13px;
  color: var(--muted);
  margin-bottom: 14px;
}
.preset-card {
  display: flex;
  align-items: center;
  gap: 12px;
  background: var(--surface);
  border-radius: var(--radius);
  box-shadow: var(--shadow-sm);
  padding: 14px 16px;
  margin-bottom: 12px;
  animation: fadeUp 0.3s ease both;
}
.preset-info {
  flex: 1;
  min-width: 0;
}
.preset-name {
  font-size: 15.5px;
  font-weight: 700;
}
.preset-items {
  font-size: 12.5px;
  color: var(--muted);
  margin: 3px 0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.preset-kcal {
  font-size: 13px;
  color: var(--brand-strong);
  font-weight: 700;
}
.preset-actions {
  display: flex;
  flex-direction: column;
  gap: 6px;
  flex: none;
}
.preset-del {
  font-size: 12px;
  color: var(--muted);
  padding: 6px 10px;
}
.preset-add {
  font-size: 13px;
  font-weight: 700;
  color: #fff;
  background: var(--brand);
  padding: 8px 14px;
  border-radius: 10px;
  transition: transform 0.15s ease;
}
.preset-add:active {
  transform: scale(0.94);
}
.empty-note {
  text-align: center;
  color: var(--muted);
  font-size: 13.5px;
  padding: 30px 16px;
}
.field-block {
  display: flex;
  flex-direction: column;
  margin-bottom: 16px;
}
.chip-row {
  display: flex;
  gap: 8px;
}
.chip-row .chip {
  flex: 1;
  justify-content: center;
}
</style>
