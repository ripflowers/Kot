<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import CalorieRing from '@/components/calorie/CalorieRing.vue'
import MealSection from '@/components/meal/MealSection.vue'
import WeightEntrySheet from '@/components/weight/WeightEntrySheet.vue'
import MealEntryDetailSheet from '@/components/meal/MealEntryDetailSheet.vue'
import EmptyState from '@/components/common/EmptyState.vue'
import { getTodaySummary, type TodaySummary } from '@/application/use-cases/summary'
import type { MealEntry, MealType } from '@/domain/types'
import { MEAL_ORDER, addDays, todayString, formatWithWeekday, formatMonthDay } from '@/utils/date'
import { formatKcal, formatWeight, formatSigned } from '@/utils/number'
import { ui, setCurrentDate, dataBus, refreshData } from '@/store'

const router = useRouter()
const summary = ref<TodaySummary | null>(null)
const loading = ref(true)

const date = computed(() => ui.currentDate)
const isToday = computed(() => date.value === todayString())
const canNext = computed(() => date.value < todayString())

const byMeal = computed<Record<MealType, MealEntry[]>>(() => {
  const out: Record<MealType, MealEntry[]> = { breakfast: [], lunch: [], dinner: [], snack: [] }
  if (summary.value) {
    for (const m of MEAL_ORDER) {
      out[m] = summary.value.entries.filter((e) => e.mealType === m)
    }
  }
  return out
})

const remaining = computed(() => summary.value?.daily.remaining ?? null)
const hasTarget = computed(() => summary.value?.daily.target != null)
const overTarget = computed(() => (remaining.value != null ? remaining.value < 0 : false))

const isEmptyToday = computed(
  () => isToday.value && summary.value != null && summary.value.entries.length === 0
)

async function load() {
  loading.value = true
  summary.value = await getTodaySummary(date.value)
  loading.value = false
}

onMounted(() => {
  load()
  window.addEventListener('keydown', onKey)
})
onUnmounted(() => window.removeEventListener('keydown', onKey))

function onKey(e: KeyboardEvent) {
  if (e.key === 'ArrowLeft') prevDay()
  else if (e.key === 'ArrowRight' && canNext.value) nextDay()
}

watch(
  () => [date.value, dataBus.tick],
  () => load(),
  { deep: true }
)

function prevDay() {
  setCurrentDate(addDays(date.value, -1))
}
function nextDay() {
  if (canNext.value) setCurrentDate(addDays(date.value, 1))
}

// Swipe on the date header
let sx = 0
function swipeStart(e: TouchEvent) {
  sx = e.touches[0].clientX
}
function swipeEnd(e: TouchEvent) {
  const dx = e.changedTouches[0].clientX - sx
  if (dx > 60) prevDay()
  else if (dx < -60 && canNext.value) nextDay()
}

// Meal entry interactions
const detailEntry = ref<MealEntry | null>(null)
const detailOpen = ref(false)
function openEntry(e: MealEntry) {
  detailEntry.value = e
  detailOpen.value = true
}
async function onDeleteEntry(e: MealEntry) {
  const { deleteMealEntry } = await import('@/application/use-cases/meal')
  const original = e
  await deleteMealEntry(e.id)
  refreshData()
  const { addToast } = await import('@/store')
  const { mealEntryRepo } = await import('@/infrastructure/db/repositories')
  addToast(`已删除 ${original.foodName}`, {
    type: 'info',
    actionLabel: '撤销',
    onAction: async () => {
      await mealEntryRepo.put(original)
      refreshData()
    }
  })
}

// Weight sheet
const weightOpen = ref(false)

function openAdd(meal?: MealType) {
  const q = new URLSearchParams()
  q.set('date', date.value)
  if (meal) q.set('meal', meal)
  router.push(`/add?${q.toString()}`)
}
</script>

<template>
  <div class="page today">
    <!-- Date header -->
    <div class="date-head" @touchstart="swipeStart" @touchend="swipeEnd">
      <button class="nav-arrow" @click="prevDay" aria-label="前一天">‹</button>
      <div class="date-center">
        <div class="date-big">
          {{ formatMonthDay(date) }}
          <span class="date-wd">· {{ formatWithWeekday(date).split(' ')[1] }}</span>
        </div>
        <div class="date-tip" v-if="!isToday">补录模式</div>
      </div>
      <button class="nav-arrow" :class="{ disabled: !canNext }" @click="nextDay" aria-label="后一天">
        ›
      </button>
    </div>

    <!-- Hero -->
    <div class="hero">
      <CalorieRing :intake="summary?.daily.intake ?? 0" :target="summary?.daily.target ?? null" :size="232" />
      <div class="hero-msg" :class="{ over: overTarget }">
        <template v-if="!hasTarget"> 设定目标后这里会显示今日预算 </template>
        <template v-else-if="remaining != null && remaining >= 0">
          预计还可以吃约 <b class="mono">{{ formatKcal(remaining) }}</b> kcal
        </template>
        <template v-else>
          今天比参考目标高约 <b class="mono">{{ formatKcal(Math.abs(remaining as number)) }}</b> kcal
        </template>
      </div>
      <div class="hero-sub" v-if="summary">
        本周平均 <b class="mono">{{ summary.weekly.averageIntake != null ? formatKcal(summary.weekly.averageIntake) : '—' }}</b>
        kcal · 已记录 {{ summary.weekly.trackedDays }}/7 天
      </div>
    </div>

    <!-- Completion (weak feedback) -->
    <transition name="fade">
      <div v-if="summary?.completion.completed" class="complete-banner">
        <span class="cb-ico">✓</span>
        今天基本记录完成，和计划非常接近。
      </div>
    </transition>

    <!-- Empty state for a fresh today -->
    <div v-if="isEmptyToday" class="empty-wrap">
      <EmptyState
        title="今天还没有饮食记录"
        desc="从第一餐开始就好，大多数记录 10 秒内就能完成。"
        emoji="🍽️"
      />
    </div>

    <!-- Meals -->
    <div class="meals">
      <MealSection
        v-for="m in MEAL_ORDER"
        :key="m"
        :meal-type="m"
        :entries="byMeal[m]"
        @add="openAdd"
        @select="openEntry"
        @delete="onDeleteEntry"
      />
    </div>

    <!-- Weight card -->
    <section class="weight-card">
      <div class="wc-head">
        <span class="wc-title">今天体重</span>
        <button class="wc-btn" @click="weightOpen = true">
          {{ summary?.weight.current != null ? '记录' : '记录体重' }}
        </button>
      </div>
      <div v-if="summary?.weight.current != null" class="wc-body">
        <div class="wc-now mono">
          {{ formatWeight(summary.weight.current) }}<span class="wc-unit">kg</span>
        </div>
        <div class="wc-7d">
          <div>
            <span class="wc-k">7日平均</span>
            <span class="wc-v mono">{{ summary.weight.sevenDayAvg != null ? formatWeight(summary.weight.sevenDayAvg) : '—' }} kg</span>
          </div>
          <div v-if="summary.weight.change30d != null">
            <span class="wc-k">30日趋势</span>
            <span class="wc-v mono" :class="summary.weight.change30d <= 0 ? 'down' : 'up'">
              {{ formatSigned(summary.weight.change30d) }} kg
            </span>
          </div>
        </div>
      </div>
      <EmptyState
        v-else
        title="还没有体重趋势"
        desc="记录几次体重后，这里会逐渐形成趋势。"
        emoji="⚖️"
      />
    </section>

    <!-- FAB -->
    <button class="fab" @click="openAdd()" aria-label="记录饮食">
      <span class="fab-plus">＋</span>
      <span class="fab-text">记录饮食</span>
    </button>

    <WeightEntrySheet :open="weightOpen" :date="date" @close="weightOpen = false" />
    <MealEntryDetailSheet :open="detailOpen" :entry="detailEntry" @close="detailOpen = false" />
  </div>
</template>

<style scoped>
.today {
  padding-top: calc(14px + var(--safe-top));
}
.date-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 8px;
}
.nav-arrow {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  font-size: 26px;
  color: var(--text-2);
  background: var(--surface);
  box-shadow: var(--shadow-sm);
  display: grid;
  place-items: center;
  transition: transform 0.15s ease;
}
.nav-arrow:active {
  transform: scale(0.9);
}
.nav-arrow.disabled {
  opacity: 0.3;
  pointer-events: none;
}
.date-center {
  text-align: center;
}
.date-big {
  font-size: 19px;
  font-weight: 800;
}
.date-wd {
  color: var(--muted);
  font-weight: 600;
  font-size: 15px;
}
.date-tip {
  font-size: 11px;
  color: var(--warn);
  font-weight: 600;
  margin-top: 2px;
}
.hero {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 18px 0 10px;
  animation: fadeUp 0.45s ease both;
}
.hero-msg {
  margin-top: 6px;
  font-size: 15px;
  color: var(--text-2);
  font-weight: 600;
}
.hero-msg b {
  color: var(--brand-strong);
  font-size: 17px;
}
.hero-msg.over b {
  color: var(--warn);
}
.hero-sub {
  font-size: 13px;
  color: var(--muted);
  margin-top: 8px;
}
.hero-sub b {
  font-weight: 700;
  color: var(--text-2);
}
.complete-banner {
  display: flex;
  align-items: center;
  gap: 8px;
  background: var(--brand-soft);
  color: var(--brand-deep);
  padding: 12px 16px;
  border-radius: 14px;
  font-size: 13.5px;
  font-weight: 600;
  margin: 6px 0 14px;
  animation: pop 0.4s cubic-bezier(0.22, 1, 0.36, 1) both;
}
.cb-ico {
  width: 22px;
  height: 22px;
  border-radius: 50%;
  background: var(--brand);
  color: #fff;
  display: grid;
  place-items: center;
  font-size: 13px;
  flex: none;
}
.empty-wrap {
  margin: 4px 0 14px;
}
.weight-card {
  background: var(--surface);
  border-radius: var(--radius);
  box-shadow: var(--shadow-sm);
  padding: 16px 18px;
  margin-bottom: 14px;
}
.wc-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.wc-title {
  font-size: 16px;
  font-weight: 700;
}
.wc-btn {
  color: var(--brand-strong);
  font-weight: 700;
  font-size: 14px;
  padding: 6px 12px;
  border-radius: 999px;
  background: var(--brand-soft);
}
.wc-body {
  display: flex;
  align-items: center;
  gap: 18px;
  margin-top: 10px;
}
.wc-now {
  font-size: 34px;
  font-weight: 800;
}
.wc-unit {
  font-size: 15px;
  color: var(--muted);
  margin-left: 3px;
}
.wc-7d {
  display: flex;
  gap: 20px;
  margin-left: auto;
}
.wc-7d > div {
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.wc-k {
  font-size: 11.5px;
  color: var(--muted);
}
.wc-v {
  font-size: 16px;
  font-weight: 700;
}
.wc-v.down {
  color: var(--brand-strong);
}
.wc-v.up {
  color: var(--warn);
}
.fab {
  position: fixed;
  left: 50%;
  transform: translateX(-50%);
  bottom: calc(76px + var(--safe-bottom));
  z-index: 60;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 14px 22px;
  border-radius: 999px;
  background: linear-gradient(135deg, var(--brand), var(--brand-strong));
  color: #fff;
  font-weight: 700;
  font-size: 16px;
  box-shadow: 0 12px 28px rgba(15, 185, 143, 0.42);
  animation: fadeUp 0.4s ease both;
}
.fab:active {
  transform: translateX(-50%) scale(0.95);
}
.fab-plus {
  font-size: 22px;
  line-height: 1;
}
</style>
