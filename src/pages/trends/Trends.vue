<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import CalorieBarChart from '@/components/charts/CalorieBarChart.vue'
import WeightLineChart from '@/components/charts/WeightLineChart.vue'
import { getTrendSummary, type TrendSummary } from '@/application/use-cases/summary'
import { formatKcal, formatWeight, formatSigned } from '@/utils/number'

const periods = [7, 30, 90]
const period = ref(7)
const trend = ref<TrendSummary | null>(null)
const loading = ref(true)

async function load() {
  loading.value = true
  trend.value = await getTrendSummary(period.value)
  loading.value = false
}
onMounted(load)
watch(period, load)

const verdictText = computed(() => {
  const t = trend.value
  if (!t) return ''
  if (!t.sufficient) return `当前记录 ${t.trackedDays} / ${t.totalDays} 天，证据还不足以判断趋势。`
  if (t.verdict === 'stable') return '最近摄入整体接近计划，节奏不错。'
  if (t.verdict === 'over') return '最近平均比参考计划偏高，不用因为单天改变安排。'
  return '最近平均比参考计划偏低，注意是否记录完整。'
})

const habitDots = computed(() => {
  const t = trend.value
  if (!t) return []
  // show last 14 days as dots using calorieSeries tail
  const tail = [...t.calorieSeries].slice(-14)
  const have = tail.map((p) => ({ on: p.tracked }))
  while (have.length < 14) have.unshift({ on: false })
  return have
})
</script>

<template>
  <div class="page trends">
    <header class="t-head">
      <h2>趋势</h2>
      <div class="period-tabs">
        <button
          v-for="p in periods"
          :key="p"
          class="pt"
          :class="{ 'pt--on': period === p }"
          @click="period = p"
        >
          {{ p }}天
        </button>
      </div>
    </header>

    <!-- Calorie -->
    <section class="card module">
      <div class="m-head">
        <span class="m-title">热量</span>
        <span v-if="trend?.avgIntake != null" class="m-avg mono">
          平均 {{ formatKcal(trend.avgIntake) }} <small>kcal/天</small>
        </span>
      </div>
      <div class="m-stats" v-if="trend">
        <div class="stat">
          <span class="stat-k">平均摄入</span>
          <span class="stat-v mono">{{ trend.avgIntake != null ? formatKcal(trend.avgIntake) : '—' }}</span>
        </div>
        <div class="stat">
          <span class="stat-k">目标</span>
          <span class="stat-v mono">{{ trend.avgTarget != null ? formatKcal(trend.avgTarget) : '—' }}</span>
        </div>
        <div class="stat">
          <span class="stat-k">与目标差异</span>
          <span
            class="stat-v mono"
            :class="trend.avgDiff != null ? (trend.avgDiff > 0 ? 'up' : 'down') : ''"
          >
            {{ trend.avgDiff != null ? formatSigned(trend.avgDiff) : '—' }}
          </span>
        </div>
      </div>
      <CalorieBarChart v-if="trend" :points="trend.calorieSeries" />
      <p class="verdict" :class="{ dim: !trend?.sufficient }">{{ verdictText }}</p>
    </section>

    <!-- Weight -->
    <section class="card module">
      <div class="m-head">
        <span class="m-title">体重</span>
        <span v-if="trend?.weightCurrent != null" class="m-avg mono">
          {{ formatWeight(trend.weightCurrent) }} <small>kg</small>
        </span>
      </div>
      <div class="m-stats" v-if="trend">
        <div class="stat">
          <span class="stat-k">7日平均</span>
          <span class="stat-v mono">{{ trend.weight7d != null ? formatWeight(trend.weight7d) : '—' }}</span>
        </div>
        <div class="stat">
          <span class="stat-k">30日趋势</span>
          <span
            class="stat-v mono"
            :class="trend.weight30dChange != null ? (trend.weight30dChange <= 0 ? 'down' : 'up') : ''"
          >
            {{ trend.weight30dChange != null ? formatSigned(trend.weight30dChange) + ' kg' : '—' }}
          </span>
        </div>
      </div>
      <WeightLineChart v-if="trend" :points="trend.weightSeries" />
      <p class="verdict dim" v-if="trend && !trend.weight7d">
        记录几次体重后，这里会显示趋势（默认看 7 日平均，避免单日波动）。
      </p>
    </section>

    <!-- Record habit -->
    <section class="card module">
      <div class="m-head">
        <span class="m-title">记录情况</span>
      </div>
      <div class="habit">
        <div class="habit-grid">
          <span
            v-for="(d, i) in habitDots"
            :key="i"
            class="dot"
            :class="{ on: d.on }"
            :style="{ animationDelay: i * 0.025 + 's' }"
          ></span>
        </div>
        <div class="habit-meta" v-if="trend">
          <span>过去 14 天</span>
          <b>{{ trend.recordHabit.trackedDays }} / 14 天</b>
          <span class="rate">{{ trend.recordHabit.rate }}%</span>
        </div>
      </div>
      <p class="verdict dim">奖励的是「记录和观察」，而不是吃得少。</p>
    </section>
  </div>
</template>

<style scoped>
.trends {
  padding-top: calc(16px + var(--safe-top));
}
.t-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 16px;
}
.t-head h2 {
  font-size: 24px;
}
.period-tabs {
  display: flex;
  gap: 4px;
  background: var(--surface-2);
  padding: 4px;
  border-radius: 12px;
}
.pt {
  padding: 7px 14px;
  border-radius: 9px;
  font-size: 13px;
  font-weight: 600;
  color: var(--muted);
}
.pt--on {
  background: var(--surface);
  color: var(--brand-strong);
  box-shadow: var(--shadow-sm);
}
.module {
  margin-bottom: 14px;
  animation: fadeUp 0.45s ease both;
}
.module:nth-child(2) {
  animation-delay: 0.05s;
}
.module:nth-child(3) {
  animation-delay: 0.12s;
}
.module:nth-child(4) {
  animation-delay: 0.19s;
}
.m-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  margin-bottom: 14px;
}
.m-title {
  font-size: 16px;
  font-weight: 700;
}
.m-avg {
  font-size: 14px;
  color: var(--brand-strong);
  font-weight: 700;
}
.m-avg small {
  font-size: 11px;
  color: var(--muted);
  font-weight: 500;
}
.m-stats {
  display: flex;
  gap: 10px;
  margin-bottom: 14px;
}
.stat {
  flex: 1;
  background: var(--surface-2);
  border-radius: 12px;
  padding: 10px 12px;
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.stat-k {
  font-size: 11.5px;
  color: var(--muted);
}
.stat-v {
  font-size: 17px;
  font-weight: 800;
}
.stat-v.up {
  color: var(--warn);
}
.stat-v.down {
  color: var(--brand-strong);
}
.verdict {
  margin-top: 14px;
  font-size: 13.5px;
  color: var(--text-2);
  line-height: 1.6;
  background: var(--brand-soft-2);
  padding: 10px 12px;
  border-radius: 12px;
}
.verdict.dim {
  color: var(--muted);
  background: var(--surface-2);
}
.habit {
  display: flex;
  flex-direction: column;
  gap: 14px;
}
.habit-grid {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  gap: 8px;
}
.dot {
  aspect-ratio: 1;
  border-radius: 7px;
  background: var(--surface-3);
  animation: pop 0.3s cubic-bezier(0.22, 1, 0.36, 1) both;
}
.dot.on {
  background: linear-gradient(135deg, var(--brand), var(--brand-strong));
  box-shadow: 0 3px 8px rgba(15, 185, 143, 0.3);
}
.habit-meta {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13.5px;
  color: var(--muted);
}
.habit-meta b {
  color: var(--text);
  font-size: 16px;
}
.habit-meta .rate {
  margin-left: auto;
  font-weight: 800;
  color: var(--brand-strong);
  font-size: 16px;
}
</style>
