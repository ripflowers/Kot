<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import FoodRow from '@/components/food/FoodRow.vue'
import ServingSelector from '@/components/food/ServingSelector.vue'
import BottomSheet from '@/components/common/BottomSheet.vue'
import EmptyState from '@/components/common/EmptyState.vue'
import type { Food, MealType } from '@/domain/types'
import { MEAL_LABELS, MEAL_ORDER, suggestedMealType, todayString } from '@/utils/date'
import { formatKcal } from '@/utils/number'
import { mealEntryRepo, foodRepo } from '@/infrastructure/db/repositories'
import { getAllFoods } from '@/application/use-cases/food'
import { getAllPresets, deleteMealPreset } from '@/application/use-cases/preset'
import { addMealEntry, buildFoodEntryInput } from '@/application/use-cases/meal'
import { createCustomFood } from '@/application/use-cases/food'
import { recentFoods, recommendFoods } from '@/domain/food/recommendation'
import type { MealEntry, MealPreset } from '@/domain/types'
import { refreshData, addToast } from '@/store'

const route = useRoute()
const router = useRouter()

const date = computed(() => (route.query.date as string) || todayString())
const meal = ref<MealType>(
  (route.query.meal as MealType) ||
    (date.value === todayString() ? suggestedMealType() : 'lunch')
)

const allEntries = ref<MealEntry[]>([])
const foods = ref<Food[]>([])
const presets = ref<MealPreset[]>([])

const query = ref('')
const activeTab = ref<'recent' | 'frequent' | 'preset'>('recent')

const searching = computed(() => query.value.trim().length > 0)
const searchResults = ref<Food[]>([])

const recommended = computed(() => recommendFoods(allEntries.value, foods.value, meal.value, 20))
const recent = computed(() => recentFoods(allEntries.value, 20))

let searchTimer: number | undefined
watch(query, (q) => {
  clearTimeout(searchTimer)
  const term = q.trim()
  if (!term) {
    searchResults.value = []
    return
  }
  searchTimer = window.setTimeout(async () => {
    searchResults.value = await foodRepo.search(term, 30)
  }, 250)
})

async function load() {
  const [entries, f, p] = await Promise.all([
    mealEntryRepo.findByRange('0000-00-00', '9999-12-31'),
    getAllFoods(),
    getAllPresets()
  ])
  allEntries.value = entries
  foods.value = f
  presets.value = p
}
onMounted(load)

// Added counter (page stays open for continuous logging)
const addedCount = ref(0)
const addedKcal = ref(0)

async function afterAdd(kcal: number, name: string) {
  addedCount.value++
  addedKcal.value += kcal
  refreshData()
  addToast(`已加入${MEAL_LABELS[meal.value]} · ${name}`, { type: 'success', duration: 1500 })
}

// Sheets
const servingFood = ref<Food | null>(null)
const servingOpen = ref(false)
function openServing(f: Food) {
  servingFood.value = f
  servingOpen.value = true
}
async function onServingAdd(payload: { servingName?: string; grams?: number; kcal: number; quantity: number }) {
  if (!servingFood.value) return
  await addMealEntry(
    buildFoodEntryInput(servingFood.value, {
      id: 'tmp',
      name: payload.servingName ?? servingFood.value.servings[0]?.name ?? '',
      grams: payload.grams,
      kcal: payload.kcal / payload.quantity
    }, meal.value, date.value, payload.quantity)
  )
  servingOpen.value = false
  await afterAdd(payload.kcal, servingFood.value.name)
}

async function quickFromFood(f: Food) {
  if (!f.servings.length) {
    openServing(f)
    return
  }
  const e = buildFoodEntryInput(f, f.servings[0], meal.value, date.value, 1)
  await addMealEntry(e)
  await afterAdd(e.kcal, f.name)
}

// Quick kcal sheet
const quickOpen = ref(false)
const quickKcal = ref<number | null>(null)
const quickNote = ref('')
async function saveQuick() {
  if (quickKcal.value == null || quickKcal.value <= 0) return
  const kcal = quickKcal.value
  const name = quickNote.value.trim() || '快速记录'
  await addMealEntry({
    date: date.value,
    mealType: meal.value,
    entryType: 'quick',
    foodName: name,
    kcal,
    note: quickNote.value.trim() || undefined
  })
  quickOpen.value = false
  quickKcal.value = null
  quickNote.value = ''
  await afterAdd(kcal, name)
}

// Custom food sheet
const customOpen = ref(false)
const cfName = ref('')
const cfMode = ref<'per100g' | 'perserving'>('per100g')
const cfKcal = ref<number | null>(null)
const cfServingName = ref('1份')
const cfServingGrams = ref<number | null>(100)
const cfAdd = ref(true)

async function saveCustom() {
  if (!cfName.value.trim() || cfKcal.value == null || cfKcal.value <= 0) return
  const servings =
    cfMode.value === 'per100g'
      ? [
          {
            name: cfServingName.value.trim() || '1份',
            grams: cfServingGrams.value ?? 100,
            kcal: Math.round(((cfKcal.value * (cfServingGrams.value ?? 100)) / 100))
          }
        ]
      : [{ name: '1份', grams: undefined, kcal: cfKcal.value }]
  const food = await createCustomFood({
    name: cfName.value.trim(),
    kcalPer100g: cfMode.value === 'per100g' ? cfKcal.value : undefined,
    servings
  })
  customOpen.value = false
  // reset
  cfName.value = ''
  cfKcal.value = null
  cfServingName.value = '1份'
  cfServingGrams.value = 100
  if (cfAdd.value) {
    await addMealEntry(buildFoodEntryInput(food, food.servings[0], meal.value, date.value, 1))
    await afterAdd(food.servings[0].kcal, food.name)
  } else {
    await load()
    addToast('已创建食物', { type: 'success' })
  }
}

// Presets
async function applyPreset(p: MealPreset) {
  for (const it of p.items) {
    await addMealEntry({
      date: date.value,
      mealType: p.defaultMealType ?? meal.value,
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
  await afterAdd(total, p.name)
}
async function removePreset(id: string) {
  await deleteMealPreset(id)
  await load()
}

function finish() {
  router.back()
}
</script>

<template>
  <div class="page add">
    <header class="add-head">
      <button class="back" @click="finish">‹</button>
      <h2>添加饮食</h2>
      <div class="meal-tabs">
        <button
          v-for="m in MEAL_ORDER"
          :key="m"
          class="mt"
          :class="{ 'mt--on': meal === m }"
          @click="meal = m"
        >
          {{ MEAL_LABELS[m] }}
        </button>
      </div>
    </header>

    <div class="search-bar">
      <span class="s-ico">🔍</span>
      <input
        class="s-input"
        v-model="query"
        placeholder="搜索食物，如 鸡胸肉"
        inputmode="search"
      />
      <button v-if="query" class="s-clear" @click="query = ''">×</button>
    </div>

    <!-- Search results -->
    <div v-if="searching" class="list">
      <FoodRow
        v-for="(f, i) in searchResults"
        :key="f.id"
        :food="f"
        :index="i"
        @quick="quickFromFood"
        @open="openServing"
      />
      <div v-if="searchResults.length" class="quick-row">
        <button class="quick-link" @click="customOpen = true">＋ 创建自定义食物「{{ query }}」</button>
        <button class="quick-link" @click="quickOpen = true">＋ 只记录热量</button>
      </div>
      <EmptyState
        v-if="!searchResults.length"
        title="没有找到相关食物"
        desc="你可以创建自定义食物，或直接记录热量。"
        emoji="🔎"
      >
        <div class="quick-row">
          <button class="quick-link" @click="customOpen = true">＋ 创建自定义食物</button>
          <button class="quick-link" @click="quickOpen = true">＋ 只记录热量</button>
        </div>
      </EmptyState>
    </div>

    <!-- Tabbed browse -->
    <div v-else class="list">
      <div class="tabs">
        <button class="tab" :class="{ 'tab--on': activeTab === 'recent' }" @click="activeTab = 'recent'">
          最近吃过
        </button>
        <button class="tab" :class="{ 'tab--on': activeTab === 'frequent' }" @click="activeTab = 'frequent'">
          常吃
        </button>
        <button class="tab" :class="{ 'tab--on': activeTab === 'preset' }" @click="activeTab = 'preset'">
          组合餐
        </button>
      </div>

      <template v-if="activeTab === 'recent'">
        <transition-group name="list" tag="div" class="flist">
          <FoodRow
            v-for="(f, i) in recent.map((r) => foods.find((x) => x.id === r.foodId)).filter(Boolean)"
            :key="(f as Food).id"
            :food="f as Food"
            :index="i"
            @quick="quickFromFood"
            @open="openServing"
          />
        </transition-group>
        <EmptyState
          v-if="!recent.length"
          title="还没有记录过"
          desc="先记几餐，这里就会显示最近吃过的食物。"
          emoji="🕒"
        />
      </template>

      <template v-else-if="activeTab === 'frequent'">
        <transition-group name="list" tag="div" class="flist">
          <FoodRow
            v-for="(r, i) in recommended"
            :key="r.foodId"
            :food="foods.find((x) => x.id === r.foodId) as Food"
            :index="i"
            @quick="quickFromFood"
            @open="openServing"
          />
        </transition-group>
        <EmptyState
          v-if="!recommended.length"
          title="常吃会根据你的记录生成"
          desc="多记录几次，这里会出现你常吃的组合。"
          emoji="⭐"
        />
      </template>

      <template v-else>
        <div v-for="p in presets" :key="p.id" class="preset-card">
          <div class="preset-info">
            <div class="preset-name">{{ p.name }}</div>
            <div class="preset-items">
              {{ p.items.map((i) => i.foodName).join('、') }}
            </div>
            <div class="preset-kcal mono">{{ formatKcal(p.items.reduce((s, i) => s + i.kcal, 0)) }} kcal</div>
          </div>
          <div class="preset-actions">
            <button class="preset-del" @click="removePreset(p.id)">删除</button>
            <button class="preset-add" @click="applyPreset(p)">一键添加</button>
          </div>
        </div>
        <EmptyState
          v-if="!presets.length"
          title="还没有组合餐"
          desc="在一餐记录完成后，可以保存为常用组合，下次一键添加。"
          emoji="🍱"
        />
      </template>

      <div class="quick-row always" v-if="activeTab !== 'preset'">
        <button class="quick-link" @click="quickOpen = true">＋ 只记录热量</button>
        <button class="quick-link" @click="customOpen = true">＋ 创建自定义食物</button>
      </div>
    </div>

    <!-- Bottom added bar -->
    <transition name="slide-up">
      <div v-if="addedCount > 0" class="added-bar">
        <span>已添加 <b>{{ addedCount }}</b> 项 · <b class="mono">{{ formatKcal(addedKcal) }}</b> kcal</span>
        <button class="added-done" @click="finish">完成</button>
      </div>
    </transition>

    <!-- Serving selector -->
    <BottomSheet :open="servingOpen" @close="servingOpen = false">
      <ServingSelector v-if="servingFood" :food="servingFood" @add="onServingAdd" @cancel="servingOpen = false" />
    </BottomSheet>

    <!-- Quick kcal -->
    <BottomSheet :open="quickOpen" title="快速记录热量" @close="quickOpen = false">
      <div class="quick-sheet">
        <div class="field-block">
          <label class="label">热量 (kcal)</label>
          <input class="field mono" type="number" inputmode="numeric" v-model.number="quickKcal" placeholder="650" />
        </div>
        <div class="field-block">
          <label class="label">备注 <span class="opt">可选</span></label>
          <input class="field" type="text" v-model="quickNote" placeholder="如：公司聚餐 / 火锅" />
        </div>
      </div>
      <template #footer>
        <button class="btn btn--primary btn--block btn--lg" :disabled="!quickKcal || quickKcal <= 0" @click="saveQuick">
          保存
        </button>
      </template>
    </BottomSheet>

    <!-- Custom food -->
    <BottomSheet :open="customOpen" title="创建食物" @close="customOpen = false">
      <div class="custom-sheet">
        <div class="field-block">
          <label class="label">名称</label>
          <input class="field" type="text" v-model="cfName" :placeholder="query || '我常吃的牛肉面'" />
        </div>
        <div class="field-block">
          <label class="label">热量表示方式</label>
          <div class="chip-row">
            <button class="chip" :class="{ 'chip--active': cfMode === 'per100g' }" @click="cfMode = 'per100g'">
              每 100g
            </button>
            <button class="chip" :class="{ 'chip--active': cfMode === 'perserving' }" @click="cfMode = 'perserving'">
              每份
            </button>
          </div>
        </div>
        <div class="field-grid" v-if="cfMode === 'per100g'">
          <div class="field-block">
            <label class="label">每 100g 热量</label>
            <input class="field mono" type="number" inputmode="numeric" v-model.number="cfKcal" placeholder="135" />
          </div>
          <div class="field-block">
            <label class="label">默认份量 (g)</label>
            <input class="field mono" type="number" inputmode="numeric" v-model.number="cfServingGrams" />
          </div>
        </div>
        <div class="field-block" v-else>
          <label class="label">每份热量 (kcal)</label>
          <input class="field mono" type="number" inputmode="numeric" v-model.number="cfKcal" placeholder="720" />
        </div>
        <label class="cf-add">
          <input type="checkbox" v-model="cfAdd" />
          创建后直接添加到{{ MEAL_LABELS[meal] }}
        </label>
      </div>
      <template #footer>
        <button
          class="btn btn--primary btn--block btn--lg"
          :disabled="!cfName.trim() || !cfKcal || cfKcal <= 0"
          @click="saveCustom"
        >
          保存
        </button>
      </template>
    </BottomSheet>
  </div>
</template>

<style scoped>
.add {
  padding-top: calc(14px + var(--safe-top));
  padding-bottom: calc(120px + var(--safe-bottom));
}
.add-head {
  display: flex;
  flex-direction: column;
  gap: 12px;
  animation: fadeUp 0.4s ease both;
}
.back {
  align-self: flex-start;
  font-size: 26px;
  color: var(--text-2);
  width: 36px;
  height: 36px;
}
.add-head h2 {
  font-size: 22px;
}
.meal-tabs {
  display: flex;
  gap: 8px;
}
.mt {
  flex: 1;
  padding: 9px 0;
  border-radius: 12px;
  background: var(--surface);
  box-shadow: var(--shadow-sm);
  font-weight: 600;
  font-size: 14px;
  color: var(--text-2);
  transition: all 0.18s ease;
}
.mt--on {
  background: var(--brand);
  color: #fff;
}
.search-bar {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 16px 0;
  padding: 12px 14px;
  background: var(--surface);
  border-radius: 14px;
  box-shadow: var(--shadow-sm);
}
.s-ico {
  font-size: 15px;
  opacity: 0.7;
}
.s-input {
  flex: 1;
  border: none;
  background: transparent;
  outline: none;
  font-size: 16px;
}
.s-input:focus {
  border-color: var(--brand);
}
.flist {
  display: flex;
  flex-direction: column;
}
.s-clear {
  color: var(--faint);
  font-size: 20px;
}
.tabs {
  display: flex;
  gap: 6px;
  margin-bottom: 8px;
}
.tab {
  flex: 1;
  padding: 10px 0;
  border-radius: 12px;
  background: var(--surface-2);
  font-weight: 600;
  font-size: 14px;
  color: var(--muted);
}
.tab--on {
  background: var(--brand-soft);
  color: var(--brand-strong);
}
.list {
  position: relative;
}
.quick-row {
  display: flex;
  gap: 10px;
  padding: 14px 0 4px;
}
.quick-row.always {
  border-top: 1px solid var(--surface-2);
  margin-top: 8px;
}
.quick-link {
  flex: 1;
  padding: 13px;
  border-radius: 14px;
  background: var(--surface-2);
  color: var(--brand-strong);
  font-weight: 600;
  font-size: 14px;
  text-align: center;
}
.preset-card {
  background: var(--surface);
  border-radius: var(--radius);
  box-shadow: var(--shadow-sm);
  padding: 14px 16px;
  margin-bottom: 12px;
  display: flex;
  align-items: center;
  gap: 12px;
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
}
.added-bar {
  position: fixed;
  left: 50%;
  transform: translateX(-50%);
  bottom: calc(14px + var(--safe-bottom));
  width: calc(100% - 32px);
  max-width: 440px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 14px 18px;
  border-radius: 16px;
  background: var(--text);
  color: var(--surface);
  box-shadow: var(--shadow-lg);
  z-index: 70;
  font-size: 14px;
}
.added-bar b {
  color: #fff;
}
.added-done {
  background: var(--brand);
  color: #fff;
  font-weight: 700;
  padding: 10px 20px;
  border-radius: 12px;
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
.field-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}
.opt {
  font-size: 11px;
  color: var(--faint);
}
.cf-add {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 14px;
  color: var(--text-2);
  margin-top: 4px;
}
</style>
