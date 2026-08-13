<script setup lang="ts">
import { ref, watch, computed } from 'vue'
import BottomSheet from '@/components/common/BottomSheet.vue'
import { recordWeight } from '@/application/use-cases/weight'
import { getAllWeights } from '@/application/use-cases/weight'
import { latestWeight } from '@/domain/weight/weight'
import { formatWithWeekday } from '@/utils/date'
import { formatWeight } from '@/utils/number'
import { refreshData, addToast } from '@/store'

const props = defineProps<{ open: boolean; date: string }>()
const emit = defineEmits<{ close: [] }>()

const weight = ref<number | null>(null)
const last = ref<number | null>(null)
const saving = ref(false)

watch(
  () => props.open,
  async (o) => {
    if (o) {
      weight.value = null
      const all = await getAllWeights()
      const lw = latestWeight(all)
      last.value = lw ? lw.weightKg : null
    }
  }
)

const canSave = computed(() => weight.value != null && weight.value > 0)

async function save() {
  if (!canSave.value || saving.value) return
  saving.value = true
  try {
    await recordWeight({ date: props.date, weightKg: weight.value as number })
    refreshData()
    addToast(`已记录 ${formatWeight(weight.value as number)} kg`, { type: 'success' })
    emit('close')
  } catch (e) {
    addToast((e as Error).message || '保存失败', { type: 'error' })
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <BottomSheet :open="open" title="记录体重" @close="emit('close')">
    <div class="w">
      <div class="w-date">{{ formatWithWeekday(date) }}</div>
      <div class="w-input-row">
        <input
          class="w-input mono"
          type="number"
          inputmode="decimal"
          step="0.1"
          v-model.number="weight"
          placeholder="69.4"
          autofocus
        />
        <span class="w-unit">kg</span>
      </div>
      <div class="w-last" v-if="last != null">上次 {{ formatWeight(last) }} kg</div>
      <div class="w-hint">建议在相似时间和条件下称重，波动会更小。</div>
    </div>
    <template #footer>
      <button class="btn btn--primary btn--block btn--lg" :disabled="!canSave" @click="save">
        保存
      </button>
    </template>
  </BottomSheet>
</template>

<style scoped>
.w {
  padding: 6px 2px 4px;
}
.w-date {
  font-size: 14px;
  color: var(--muted);
  font-weight: 600;
  margin-bottom: 16px;
}
.w-input-row {
  display: flex;
  align-items: baseline;
  gap: 8px;
  border-bottom: 2px solid var(--brand);
  padding-bottom: 8px;
}
.w-input {
  flex: 1;
  border: none;
  background: transparent;
  font-size: 44px;
  font-weight: 800;
  outline: none;
  width: 100%;
}
.w-unit {
  font-size: 20px;
  color: var(--muted);
  font-weight: 600;
}
.w-last {
  margin-top: 12px;
  font-size: 13.5px;
  color: var(--muted);
}
.w-hint {
  margin-top: 18px;
  font-size: 12.5px;
  color: var(--faint);
  line-height: 1.6;
}
</style>
