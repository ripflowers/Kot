<script setup lang="ts">
import { computed, ref, onMounted } from 'vue'
import { formatKcal } from '@/utils/number'

const props = withDefaults(
  defineProps<{
    intake: number
    target: number | null
    size?: number
  }>(),
  { size: 240 }
)

const animated = ref(false)
onMounted(() => requestAnimationFrame(() => (animated.value = true)))

const r = computed(() => (props.size - 26) / 2)
const c = computed(() => 2 * Math.PI * r.value)
const hasTarget = computed(() => props.target != null && props.target > 0)
const ratio = computed(() =>
  hasTarget.value ? Math.min(props.intake / (props.target as number), 1) : 0
)
const dashOffset = computed(() =>
  animated.value ? c.value * (1 - ratio.value) : c.value
)
const over = computed(
  () => hasTarget.value && props.intake > (props.target as number)
)
const center = computed(() => props.size / 2)
</script>

<template>
  <div class="ring-wrap" :style="{ width: size + 'px', height: size + 'px' }">
    <svg :width="size" :height="size" :viewBox="`0 0 ${size} ${size}`" class="-rotate-90">
      <defs>
        <linearGradient :id="`grad-${size}`" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#1fd6a4" />
          <stop offset="100%" stop-color="#0a9c77" />
        </linearGradient>
      </defs>
      <circle
        :cx="center"
        :cy="center"
        :r="r"
        fill="none"
        stroke="var(--surface-3)"
        :stroke-width="16"
      />
      <circle
        v-if="hasTarget"
        :cx="center"
        :cy="center"
        :r="r"
        fill="none"
        :stroke="over ? 'var(--warn)' : `url(#grad-${size})`"
        :stroke-width="16"
        stroke-linecap="round"
        :stroke-dasharray="c"
        :stroke-dashoffset="dashOffset"
        class="ring-progress"
      />
    </svg>
    <div class="ring-center">
      <div class="ring-num mono">{{ formatKcal(intake) }}</div>
      <div class="ring-unit">kcal</div>
      <div class="ring-target" v-if="hasTarget">目标 {{ formatKcal(target as number) }}</div>
      <div class="ring-target" v-else>设定目标后显示</div>
    </div>
  </div>
</template>

<style scoped>
.ring-wrap {
  position: relative;
  display: grid;
  place-items: center;
}
.-rotate-90 {
  transform: rotate(-90deg);
}
.ring-progress {
  transition: stroke-dashoffset 1s cubic-bezier(0.22, 1, 0.36, 1);
}
.ring-center {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
}
.ring-num {
  font-size: 46px;
  font-weight: 800;
  letter-spacing: -0.02em;
  line-height: 1;
  color: var(--text);
}
.ring-unit {
  font-size: 13px;
  color: var(--muted);
  margin-top: 2px;
  font-weight: 600;
}
.ring-target {
  font-size: 13px;
  color: var(--muted);
  margin-top: 8px;
  font-weight: 600;
}
</style>
