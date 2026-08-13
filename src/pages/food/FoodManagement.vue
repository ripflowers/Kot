<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import BottomSheet from '@/components/common/BottomSheet.vue'
import { getAllFoods, createCustomFood, updateCustomFood, deleteCustomFood, toggleFavorite } from '@/application/use-cases/food'
import { foodRepo } from '@/infrastructure/db/repositories'
import type { Food } from '@/domain/types'
import { formatKcal } from '@/utils/number'
import { refreshData, addToast, dataBus } from '@/store'

const router = useRouter()
const foods = ref<Food[]>([])
const query = ref('')

const customFoods = computed(() => foods.value.filter((f) => f.source === 'custom'))
const filtered = computed(() => {
  const q = query.value.trim().toLowerCase()
  const list = customFoods.value
  if (!q) return list
  return list.filter((f) => f.name.toLowerCase().includes(q))
})

async function load() {
  foods.value = await getAllFoods()
}
onMounted(load)
watch(() => dataBus.tick, load)

async function onToggleFav(f: Food) {
  await toggleFavorite(f.id)
  refreshData()
}

// Edit / create sheet
const sheetOpen = ref(false)
const editing = ref<Food | null>(null)
const cfName = ref('')
const cfKcal = ref<number | null>(null)
const cfServingGrams = ref<number | null>(100)
const cfFav = ref(false)

function openCreate() {
  editing.value = null
  cfName.value = query.value.trim()
  cfKcal.value = null
  cfServingGrams.value = 100
  cfFav.value = false
  sheetOpen.value = true
}
function openEdit(f: Food) {
  editing.value = f
  cfName.value = f.name
  cfKcal.value = f.kcalPer100g ?? f.servings[0]?.kcal ?? null
  cfServingGrams.value = f.servings[0]?.grams ?? 100
  cfFav.value = f.favorite
  sheetOpen.value = true
}

async function save() {
  if (!cfName.value.trim() || cfKcal.value == null || cfKcal.value <= 0) return
  const servings = [
    {
      name: '1份',
      grams: cfServingGrams.value ?? undefined,
      kcal: cfServingGrams.value
        ? Math.round((cfKcal.value * (cfServingGrams.value ?? 100)) / 100)
        : cfKcal.value
    }
  ]
  if (editing.value) {
    await updateCustomFood({ id: editing.value.id, name: cfName.value.trim(), kcalPer100g: cfKcal.value, servings, favorite: cfFav.value })
    addToast('已更新', { type: 'success' })
  } else {
    await createCustomFood({ name: cfName.value.trim(), kcalPer100g: cfKcal.value, servings, favorite: cfFav.value })
    addToast('已创建食物', { type: 'success' })
  }
  sheetOpen.value = false
  refreshData()
}

async function onDelete(f: Food) {
  const original = f
  await deleteCustomFood(f.id)
  refreshData()
  addToast(`已删除 ${original.name}`, {
    type: 'info',
    actionLabel: '撤销',
    onAction: async () => {
      await foodRepo.put(original)
      refreshData()
    }
  })
}
</script>

<template>
  <div class="page foods">
    <header class="f-head">
      <button class="back" @click="router.back()">‹</button>
      <h2>我的食物</h2>
      <button class="add-btn" @click="openCreate">＋</button>
    </header>

    <div class="search-bar">
      <span class="s-ico">🔍</span>
      <input class="s-input" v-model="query" placeholder="搜索我的食物" />
    </div>

    <div class="list">
      <div v-for="(f, i) in filtered" :key="f.id" class="food-card" :style="{ animationDelay: i * 0.04 + 's' }">
        <button class="fav" :class="{ on: f.favorite }" @click="onToggleFav(f)" aria-label="收藏">
          ★
        </button>
        <div class="f-info">
          <div class="f-name">{{ f.name }}</div>
          <div class="f-sub">
            {{ f.kcalPer100g != null ? formatKcal(f.kcalPer100g) + ' kcal/100g' : '自定义热量' }}
          </div>
        </div>
        <div class="f-acts">
          <button class="f-edit" @click="openEdit(f)">编辑</button>
          <button class="f-del" @click="onDelete(f)">删除</button>
        </div>
      </div>

      <p v-if="!filtered.length" class="empty-note">
        {{ query ? '没有匹配的食物，点右上角 ＋ 创建。' : '还没有自定义食物。记录时创建的食物会出现在这里。' }}
      </p>
    </div>

    <BottomSheet :open="sheetOpen" :title="editing ? '编辑食物' : '创建食物'" @close="sheetOpen = false">
      <div class="cf">
        <div class="field-block">
          <label class="label">名称</label>
          <input class="field" type="text" v-model="cfName" placeholder="我常吃的牛肉面" />
        </div>
        <div class="field-grid">
          <div class="field-block">
            <label class="label">每 100g 热量</label>
            <input class="field mono" type="number" inputmode="numeric" v-model.number="cfKcal" placeholder="135" />
          </div>
          <div class="field-block">
            <label class="label">默认份量 (g)</label>
            <input class="field mono" type="number" inputmode="numeric" v-model.number="cfServingGrams" />
          </div>
        </div>
        <label class="cf-fav">
          <input type="checkbox" v-model="cfFav" /> 收藏到常用
        </label>
      </div>
      <template #footer>
        <button class="btn btn--primary btn--block btn--lg" :disabled="!cfName.trim() || !cfKcal || cfKcal <= 0" @click="save">
          保存
        </button>
      </template>
    </BottomSheet>
  </div>
</template>

<style scoped>
.foods {
  padding-top: calc(14px + var(--safe-top));
}
.f-head {
  display: flex;
  align-items: center;
  margin-bottom: 14px;
}
.back {
  font-size: 26px;
  color: var(--text-2);
  width: 34px;
}
.f-head h2 {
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
.search-bar {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 16px;
  padding: 12px 14px;
  background: var(--surface);
  border-radius: 14px;
  box-shadow: var(--shadow-sm);
}
.s-ico {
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
.food-card {
  display: flex;
  align-items: center;
  gap: 12px;
  background: var(--surface);
  border-radius: var(--radius);
  padding: 14px 16px;
  margin-bottom: 10px;
  box-shadow: var(--shadow-sm);
  animation: fadeUp 0.3s ease both;
}
.fav {
  font-size: 20px;
  color: var(--faint);
  flex: none;
  transition: transform 0.15s ease, color 0.2s ease;
}
.fav:active {
  transform: scale(0.78);
}
.fav.on {
  color: var(--warn);
  animation: pop 0.35s cubic-bezier(0.22, 1, 0.36, 1);
}
.f-info {
  flex: 1;
  min-width: 0;
}
.f-name {
  font-size: 15.5px;
  font-weight: 600;
}
.f-sub {
  font-size: 12.5px;
  color: var(--muted);
}
.f-acts {
  display: flex;
  gap: 6px;
  flex: none;
}
.f-edit,
.f-del {
  font-size: 13px;
  padding: 7px 12px;
  border-radius: 10px;
  font-weight: 600;
}
.f-edit {
  color: var(--text-2);
  background: var(--surface-2);
}
.f-del {
  color: var(--danger);
  background: var(--danger-soft);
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
.field-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}
.cf-fav {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 14px;
  color: var(--text-2);
}
</style>
