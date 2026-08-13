<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import BottomSheet from '@/components/common/BottomSheet.vue'
import { getProfile } from '@/application/use-cases/profile'
import { getActiveGoal, getGoalSuggestion, updateGoal } from '@/application/use-cases/goal'
import { ACTIVITY_LABELS, GOAL_LABELS } from '@/domain/calorie/config'
import type { Goal, GoalType, Profile } from '@/domain/types'
import { ageFromBirthDate } from '@/utils/date'
import { formatKcal } from '@/utils/number'
import { refreshData, addToast, dataBus } from '@/store'

const router = useRouter()
const profile = ref<Profile | null>(null)
const goal = ref<Goal | null>(null)

const age = computed(() => (profile.value ? ageFromBirthDate(profile.value.birthDate) : 0))

async function load() {
  const [p, g] = await Promise.all([getProfile(), getActiveGoal()])
  profile.value = p ?? null
  goal.value = g
}
onMounted(load)
watch(() => dataBus.tick, load)

// Goal edit sheet
const goalOpen = ref(false)
const editType = ref<GoalType>('lose')
const suggested = ref(0)
const ree = ref(0)
const tdee = ref(0)
const useSystem = ref(true)
const customKcal = ref(0)

async function openGoalEdit() {
  if (!goal.value) return
  editType.value = goal.value.type
  customKcal.value = goal.value.dailyCalorieTarget
  useSystem.value = true
  const s = await getGoalSuggestion(editType.value)
  suggested.value = s.recommendedTarget
  ree.value = s.ree
  tdee.value = s.tdee
  goalOpen.value = true
}

watch(editType, async (t) => {
  const s = await getGoalSuggestion(t)
  suggested.value = s.recommendedTarget
  ree.value = s.ree
  tdee.value = s.tdee
  if (useSystem.value) customKcal.value = s.recommendedTarget
})

const belowFloor = computed(() => !useSystem.value && customKcal.value > 0 && customKcal.value < ree.value)

async function saveGoal() {
  const target = useSystem.value ? suggested.value : customKcal.value
  await updateGoal({ type: editType.value, dailyCalorieTarget: target })
  goalOpen.value = false
  refreshData()
  addToast('目标已更新', { type: 'success' })
}
</script>

<template>
  <div class="page profile">
    <header class="p-head">
      <h2>我的</h2>
    </header>

    <section class="goal-card" @click="openGoalEdit" v-if="goal">
      <div class="goal-top">
        <span class="goal-label">当前目标 · {{ GOAL_LABELS[goal.type] }}</span>
        <span class="goal-edit">调整 ›</span>
      </div>
      <div class="goal-num mono">{{ formatKcal(goal.dailyCalorieTarget) }} <small>kcal/天</small></div>
      <div class="goal-sub">这是参考摄入，可随时按真实趋势调整。</div>
    </section>

    <section class="card info-card">
      <h3 class="info-title">身体数据</h3>
      <div class="info-row">
        <span>身高</span><b class="mono">{{ profile?.heightCm ?? '—' }} cm</b>
      </div>
      <div class="info-row">
        <span>年龄</span><b class="mono">{{ age || '—' }}</b>
      </div>
      <div class="info-row">
        <span>活动水平</span><b>{{ profile ? ACTIVITY_LABELS[profile.activityLevel] : '—' }}</b>
      </div>
    </section>

    <section class="menu">
      <button class="menu-item" @click="router.push('/foods')">
        <span class="mi-ico">🍎</span> 食物管理 <span class="mi-arrow">›</span>
      </button>
      <button class="menu-item" @click="router.push('/presets')">
        <span class="mi-ico">🍱</span> 组合餐 <span class="mi-arrow">›</span>
      </button>
      <button class="menu-item" @click="router.push('/data')">
        <span class="mi-ico">💾</span> 数据管理 <span class="mi-arrow">›</span>
      </button>
    </section>

    <!-- Goal edit -->
    <BottomSheet :open="goalOpen" title="调整计划" @close="goalOpen = false">
      <div class="ge">
        <div class="field-block">
          <label class="label">目标</label>
          <div class="chip-row">
            <button
              v-for="g in (['lose','maintain','gain'] as GoalType[])"
              :key="g"
              class="chip"
              :class="{ 'chip--active': editType === g }"
              @click="editType = g"
            >
              {{ GOAL_LABELS[g] }}
            </button>
          </div>
        </div>

        <div class="sugg">
          <div class="sugg-row">
            <span>系统建议</span>
            <b class="mono">{{ formatKcal(suggested) }} kcal/天</b>
          </div>
          <div class="sugg-row sub">
            <span>维持约需 TDEE</span>
            <b class="mono">{{ formatKcal(tdee) }} kcal</b>
          </div>
          <div class="sugg-row sub">
            <span>基础能量 REE</span>
            <b class="mono">{{ formatKcal(ree) }} kcal</b>
          </div>
        </div>

        <div class="mode-row">
          <button class="mode" :class="{ 'mode--on': useSystem }" @click="useSystem = true">
            使用系统建议
          </button>
          <button class="mode" :class="{ 'mode--on': !useSystem }" @click="useSystem = false">
            自定义
          </button>
        </div>

        <div class="field-block" v-if="!useSystem">
          <label class="label">每日参考热量 (kcal)</label>
          <input class="field mono" type="number" inputmode="numeric" v-model.number="customKcal" />
        </div>

        <transition name="fade">
          <p v-if="belowFloor" class="warn-box">
            这个目标明显低于系统估算的基础能量需求。如果计划长期采用较低摄入，建议先获得专业营养或医疗建议。
          </p>
        </transition>
      </div>
      <template #footer>
        <button class="btn btn--primary btn--block btn--lg" @click="saveGoal">保存</button>
      </template>
    </BottomSheet>
  </div>
</template>

<style scoped>
.profile {
  padding-top: calc(16px + var(--safe-top));
}
.p-head {
  margin-bottom: 16px;
}
.p-head h2 {
  font-size: 24px;
}
.goal-card {
  background: linear-gradient(150deg, var(--brand), var(--brand-strong));
  color: #fff;
  border-radius: var(--radius-lg);
  padding: 20px;
  box-shadow: 0 14px 34px rgba(15, 185, 143, 0.32);
  margin-bottom: 14px;
  animation: fadeUp 0.4s ease both;
  transition: transform 0.15s ease;
  cursor: pointer;
}
.goal-card:active {
  transform: scale(0.985);
}
.goal-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 13.5px;
  opacity: 0.92;
  font-weight: 600;
}
.goal-edit {
  opacity: 0.85;
}
.goal-num {
  font-size: 40px;
  font-weight: 800;
  margin-top: 8px;
}
.goal-num small {
  font-size: 16px;
  font-weight: 600;
  opacity: 0.9;
}
.goal-sub {
  font-size: 12.5px;
  opacity: 0.85;
  margin-top: 4px;
}
.info-card {
  margin-bottom: 14px;
  animation: fadeUp 0.4s ease both;
  animation-delay: 0.08s;
}
.info-title {
  font-size: 15px;
  margin-bottom: 8px;
}
.info-row {
  display: flex;
  justify-content: space-between;
  padding: 11px 0;
  border-bottom: 1px solid var(--surface-2);
  font-size: 14.5px;
}
.info-row:last-child {
  border-bottom: none;
}
.info-row span {
  color: var(--muted);
}
.menu {
  background: var(--surface);
  border-radius: var(--radius);
  box-shadow: var(--shadow-sm);
  overflow: hidden;
  animation: fadeUp 0.4s ease both;
  animation-delay: 0.16s;
}
.menu-item {
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
  padding: 16px 18px;
  font-size: 15.5px;
  font-weight: 600;
  border-bottom: 1px solid var(--surface-2);
  transition: background 0.15s ease;
}
.menu-item:active {
  background: var(--surface-2);
}
.menu-item:last-child {
  border-bottom: none;
}
.mi-ico {
  font-size: 20px;
}
.mi-arrow {
  margin-left: auto;
  color: var(--faint);
  font-size: 20px;
}
.ge {
  display: flex;
  flex-direction: column;
  gap: 16px;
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
.sugg {
  background: var(--surface-2);
  border-radius: 14px;
  padding: 14px 16px;
}
.sugg-row {
  display: flex;
  justify-content: space-between;
  font-size: 14px;
  padding: 4px 0;
}
.sugg-row.sub {
  color: var(--muted);
  font-size: 12.5px;
}
.mode-row {
  display: flex;
  gap: 8px;
}
.mode {
  flex: 1;
  padding: 11px;
  border-radius: 12px;
  background: var(--surface-2);
  font-weight: 600;
  font-size: 14px;
  color: var(--muted);
}
.mode--on {
  background: var(--brand-soft);
  color: var(--brand-strong);
}
.warn-box {
  background: var(--warn-soft);
  color: #9a6a14;
  padding: 12px 14px;
  border-radius: 12px;
  font-size: 13px;
  line-height: 1.6;
}
</style>
