<script setup lang="ts">
import { computed } from 'vue'
import type { CaloriePoint } from '@/domain/trend/trend'
import { weekdayLabel, formatMonthDay } from '@/utils/date'
import { formatKcal } from '@/utils/number'

const props = defineProps<{
  points: CaloriePoint[]
  height?: number
}>()

const H = computed(() => props.height ?? 170)
const W = computed(() => Math.max(props.points.length * 38, 200))
const PAD = 18

const maxVal = computed(() => {
  const vals = props.points.flatMap((p) => [p.intake, p.target ?? 0])
  const m = Math.max(1, ...vals)
  return m * 1.18
})

function y(val: number): number {
  return H.value - PAD - (val / maxVal.value) * (H.value - PAD - 8)
}

const bars = computed(() =>
  props.points.map((p, i) => {
    const bw = 22
    const step = W.value / props.points.length
    const x = step * i + (step - bw) / 2
    const h = Math.max(0, H.value - PAD - y(p.intake))
    const over = p.target != null && p.intake > p.target
    return { ...p, x, bw, h, y: H.value - PAD - h, over, i, step }
  })
)

const targetY = computed(() => {
  const t = props.points.find((p) => p.target != null)?.target
  return t != null ? y(t) : null
})

const chartH = computed(() => `${H.value}px`)
</script>

<template>
  <div class="chart">
    <svg :viewBox="`0 0 ${W} ${H}`" class="chart-svg" preserveAspectRatio="none">
      <!-- target line -->
      <line
        v-if="targetY != null"
        :x1="0"
        :x2="W"
        :y1="targetY"
        :y2="targetY"
        class="target-line"
      />
      <text v-if="targetY != null" :x="W - 2" :y="targetY - 4" class="target-text" text-anchor="end">
        目标 {{ formatKcal(points.find((p) => p.target != null)?.target as number) }}
      </text>

      <g v-for="b in bars" :key="b.date">
        <rect
          v-if="b.tracked"
          :x="b.x"
          :y="b.y"
          :width="b.bw"
          :height="b.h"
          rx="6"
          class="bar"
          :class="{ 'bar--over': b.over }"
          :style="{ animationDelay: b.i * 45 + 'ms' }"
        />
        <rect v-else :x="b.x" :y="H - PAD - 4" :width="b.bw" :height="4" rx="2" class="bar-empty" />
      </g>
    </svg>
    <div class="x-axis">
      <div v-for="b in bars" :key="b.date" class="x-label" :class="{ 'x-label--dim': !b.tracked }">
        <span class="x-wd">{{ weekdayLabel(b.date) }}</span>
        <span class="x-md">{{ formatMonthDay(b.date).replace(/(\d+)月/, '$1/').replace(/日/, '') }}</span>
      </div>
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
.target-line {
  stroke: var(--brand);
  stroke-width: 1.5;
  stroke-dasharray: 5 5;
  opacity: 0.65;
}
.target-text {
  fill: var(--brand-strong);
  font-size: 10px;
  font-weight: 600;
}
.bar {
  fill: var(--brand);
  opacity: 0.92;
  transform-box: fill-box;
  transform-origin: bottom;
  animation: growBar 0.7s cubic-bezier(0.22, 1, 0.36, 1) both;
}
.bar--over {
  fill: var(--warn);
}
@keyframes growBar {
  from {
    transform: scaleY(0);
    opacity: 0;
  }
  to {
    transform: scaleY(1);
    opacity: 0.92;
  }
}
.bar-empty {
  fill: var(--surface-3);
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
.x-label--dim .x-wd {
  color: var(--faint);
}
</style>
