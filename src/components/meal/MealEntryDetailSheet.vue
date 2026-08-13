<script setup lang="ts">
import { ref, watch } from 'vue'
import type { MealEntry, MealType } from '@/domain/types'
import BottomSheet from '@/components/common/BottomSheet.vue'
import { updateMealEntry, deleteMealEntry } from '@/application/use-cases/meal'
import { mealEntryRepo } from '@/infrastructure/db/repositories'
import { MEAL_LABELS, MEAL_ORDER } from '@/utils/date'
import { refreshData, addToast } from '@/store'

const props = defineProps<{ open: boolean; entry: MealEntry | null }>()
const emit = defineEmits<{ close: [] }>()

const kcal = ref(0)
const mealType = ref<MealType>('breakfast')
const note = ref<string>('')

watch(
  () => props.entry,
  (e) => {
    if (e) {
      kcal.value = e.kcal
      mealType.value = e.mealType
      note.value = e.note ?? ''
    }
  }
)

async function save() {
  if (!props.entry) return
  await updateMealEntry({
    id: props.entry.id,
    kcal: Number(kcal.value) || 0,
    mealType: mealType.value,
    note: note.value.trim() || undefined
  })
  refreshData()
  addToast('已更新', { type: 'success' })
  emit('close')
}

async function remove() {
  if (!props.entry) return
  const original = props.entry
  await deleteMealEntry(original.id)
  refreshData()
  addToast(`已删除 ${original.foodName}`, {
    type: 'info',
    actionLabel: '撤销',
    onAction: async () => {
      await mealEntryRepo.put(original)
      refreshData()
      addToast('已恢复', { type: 'success' })
    }
  })
  emit('close')
}
</script>

<template>
  <BottomSheet :open="open" :title="entry?.foodName ?? '记录'" @close="emit('close')">
    <div class="d" v-if="entry">
      <div class="field-block">
        <label class="label">餐次</label>
        <div class="chip-row">
          <button
            v-for="m in MEAL_ORDER"
            :key="m"
            class="chip"
            :class="{ 'chip--active': mealType === m }"
            @click="mealType = m"
          >
            {{ MEAL_LABELS[m] }}
          </button>
        </div>
      </div>

      <div class="field-block">
        <label class="label">热量 (kcal)</label>
        <input class="field mono" type="number" inputmode="numeric" v-model.number="kcal" />
      </div>

      <div class="field-block">
        <label class="label">备注 <span class="opt">可选</span></label>
        <input class="field" type="text" v-model="note" placeholder="如：公司聚餐" />
      </div>
    </div>
    <template #footer>
      <div class="foot">
        <button class="btn btn--ghost foot-del" @click="remove">删除</button>
        <button class="btn btn--primary" @click="save">保存</button>
      </div>
    </template>
  </BottomSheet>
</template>

<style scoped>
.d {
  display: flex;
  flex-direction: column;
  gap: 18px;
  padding: 4px 2px;
}
.field-block {
  display: flex;
  flex-direction: column;
}
.chip-row {
  display: flex;
  gap: 8px;
}
.chip-row .chip {
  flex: 1;
  justify-content: center;
}
.opt {
  font-size: 11px;
  color: var(--faint);
  font-weight: 500;
}
.foot {
  display: flex;
  gap: 12px;
}
.foot .btn--primary {
  flex: 1;
}
.foot-del {
  color: var(--danger);
  flex: none;
  width: 96px;
}
</style>
