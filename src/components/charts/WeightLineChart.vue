<script setup lang="ts">
import { computed } from 'vue'
import type { WeightPoint } from '@/domain/weight/weight'
import { weekdayLabel, formatMonthDay } from '@/utils/date'
import { formatWeight } from '@/utils/number'

const props = defineProps<{
  points: WeightPoint[]
  height?: number
}>()

const H = computed(() => props.height ?? 170)
const PAD_T = 16
const PAD_B = 18

const allVals = computed(() => {
  const v: number[] = []
  for (const p of props.points) {
    if (p.weight != null) v.push(p.weight)
    if (p.sevenDayAvg != null) v.push(p.sevenDayAvg)
  }
  return v
})

const minV = computed(() => (allVals.value.length ? Math.min(...allVals.value) : 60))
const maxV = computed(() => (allVals.value.length ? Math.max(...allVals.value) : 80))
const span = computed(() => Math.max(0.4, maxV.value - minV.value))
const yOf = (val: number) =>
  PAD_T + (1 - (val - minV.value) / span.value) * (H.value - PAD_T - PAD_B)

const W = computed(() => Math.max(props.points.length * 34, 200))
const xOf = (i: number) => (props.points.length <= 1 ? W.value / 2 : (W.value / (props.points.length - 1)) * i)

const avgPath = computed(() => {
  const pts = props.points
    .map((p, i) => (p.sevenDayAvg != null ? `${xOf(i)},${yOf(p.sevenDayAvg)}` : null))
    .filter(Boolean)
  return pts.length ? 'M' + pts.join(' L') : ''
})

const rawDots = computed(() =>
  props.points
    .map((p, i) => (p.weight != null ? { x: xOf(i), y: yOf(p.weight) } : null))
    .filter(Boolean) as { x: number; y: number }[]
)

const chartH = computed(() => `${H.value}px`)
const firstVal = computed(() => props.points.find((p) => p.sevenDayAvg != null)?.sevenDayAvg)
const lastVal = computed(() => {
  const rev = [...props.points].reverse().find((p) => p.sevenDayAvg != null)
  return rev?.sevenDayAvg
})
</script>

<template>
  <div class="chart">
    <svg :viewBox="`0 0 ${W} ${H}`" class="chart-svg" preserveAspectRatio="none">
      <defs>
        <linearGradient id="wGrad" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="#1fd6a4" />
          <stop offset="100%" stop-color="#0a9c77" />
        </linearGradient>
      </defs>
      <path :d="avgPath" class="avg-line" pathLength="1" />
      <circle
        v-for="(d, i) in rawDots"
        :key="i"
        :cx="d.x"
        :cy="d.y"
        r="2.6"
        class="raw-dot"
      />
    </svg>
    <div class="x-axis">
      <div v-for="p in points" :key="p.date" class="x-label">
        <span class="x-wd">{{ weekdayLabel(p.date) }}</span>
        <span class="x-md">{{ formatMonthDay(p.date).replace(/日/, '').replace(/(\d+)月/, '$1/') }}</span>
      </div>
    </div>
    <div class="legend" v-if="firstVal != null && lastVal != null">
      <span class="dot dot--avg"></span> 7日平均
      <span class="dot dot--raw"></span> 每日体重
      <span class="lg-val mono">{{ formatWeight(lastVal) }} kg</span>
    </div>
  </div>
</template>

<style scoped>
.chart {
  width: 100%;
}
.chart-svg {
  width: 100%;
  height: v-bind(chartH);
  display: block;
  overflow: visible;
}
.avg-line {
  fill: none;
  stroke: url(#wGrad);
  stroke-width: 2.5;
  stroke-linecap: round;
  stroke-linejoin: round;
  stroke-dasharray: 1;
  stroke-dashoffset: 1;
  animation: draw 1.1s cubic-bezier(0.22, 1, 0.36, 1) forwards;
}
@keyframes draw {
  to {
    stroke-dashoffset: 0;
  }
}
.raw-dot {
  fill: var(--muted);
  opacity: 0.5;
  animation: pop 0.5s ease both;
}
.x-axis {
  display: flex;
  margin-top: 6px;
}
.x-label {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1px;
}
.x-wd {
  font-size: 11px;
  font-weight: 600;
  color: var(--text-2);
}
.x-md {
  font-size: 9px;
  color: var(--faint);
}
.legend {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-top: 10px;
  font-size: 12px;
  color: var(--muted);
}
.dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  display: inline-block;
}
.dot--avg {
  background: var(--brand);
}
.dot--raw {
  background: var(--muted);
}
.lg-val {
  margin-left: auto;
  font-weight: 700;
  color: var(--text);
}
</style>
