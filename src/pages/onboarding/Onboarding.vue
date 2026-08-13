<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import { onboardingDraft } from './draft'
import { ACTIVITY_LABELS, ACTIVITY_DESCRIPTIONS, GOAL_LABELS } from '@/domain/calorie/config'
import type { ActivityLevel, GoalType, Sex } from '@/domain/types'
import BottomSheet from '@/components/common/BottomSheet.vue'

const router = useRouter()

const goalOptions: GoalType[] = ['lose', 'maintain', 'gain']
const sexOptions: Sex[] = ['male', 'female']

const activitySheet = ref(false)
const showMinorWarn = ref(false)

function selectActivity(level: ActivityLevel) {
  onboardingDraft.activityLevel = level
  activitySheet.value = false
}

const minorLose = computed(
  () => onboardingDraft.age != null && onboardingDraft.age < 18 && onboardingDraft.type === 'lose'
)

const canCompute = computed(() => {
  const d = onboardingDraft
  return (
    d.age != null &&
    d.age >= 10 &&
    d.age <= 100 &&
    d.heightCm != null &&
    d.heightCm >= 120 &&
    d.heightCm <= 230 &&
    d.weightKg != null &&
    d.weightKg >= 30 &&
    d.weightKg <= 300 &&
    !minorLose.value
  )
})

function compute() {
  if (!canCompute.value) {
    if (minorLose.value) {
      showMinorWarn.value = true
    }
    return
  }
  router.push('/goal-result')
}
</script>

<template>
  <div class="page onboard">
    <header class="ob-head">
      <h2>建立你的基础档案</h2>
      <p class="hint">只用于计算你的初始热量目标，不会上传。</p>
    </header>

    <div class="form">
      <div class="field-block">
        <label class="label">目标</label>
        <div class="chip-row">
          <button
            v-for="g in goalOptions"
            :key="g"
            class="chip"
            :class="{ 'chip--active': onboardingDraft.type === g }"
            @click="onboardingDraft.type = g"
          >
            {{ GOAL_LABELS[g] }}
          </button>
        </div>
      </div>

      <div class="field-block">
        <label class="label">性别</label>
        <div class="chip-row">
          <button
            v-for="s in sexOptions"
            :key="s"
            class="chip"
            :class="{ 'chip--active': onboardingDraft.sex === s }"
            @click="onboardingDraft.sex = s"
          >
            {{ s === 'male' ? '男' : '女' }}
          </button>
        </div>
      </div>

      <div class="field-grid">
        <div class="field-block">
          <label class="label">年龄</label>
          <input
            class="field"
            type="number"
            inputmode="numeric"
            v-model.number="onboardingDraft.age"
            placeholder="35"
          />
        </div>
        <div class="field-block">
          <label class="label">身高 (cm)</label>
          <input
            class="field"
            type="number"
            inputmode="decimal"
            v-model.number="onboardingDraft.heightCm"
            placeholder="175"
          />
        </div>
      </div>

      <div class="field-grid">
        <div class="field-block">
          <label class="label">当前体重 (kg)</label>
          <input
            class="field"
            type="number"
            inputmode="decimal"
            v-model.number="onboardingDraft.weightKg"
            placeholder="72.5"
          />
        </div>
        <div class="field-block">
          <label class="label">目标体重 (kg) <span class="opt">可选</span></label>
          <input
            class="field"
            type="number"
            inputmode="decimal"
            v-model.number="onboardingDraft.targetWeightKg"
            placeholder="68"
          />
        </div>
      </div>

      <div class="field-block">
        <label class="label">日常活动量</label>
        <button class="activity-btn" @click="activitySheet = true">
          <span>{{ ACTIVITY_LABELS[onboardingDraft.activityLevel] }}</span>
          <span class="activity-desc">{{ ACTIVITY_DESCRIPTIONS[onboardingDraft.activityLevel] }}</span>
          <span class="chev">›</span>
        </button>
      </div>

      <transition name="fade">
        <p v-if="minorLose" class="warn-box">
          <span class="warn-ico">⚠️</span>
          当前版本的热量目标算法仅面向成年人设计。请选择「保持」或「增重」，或咨询专业营养 / 医疗建议。
        </p>
      </transition>
    </div>

    <div class="ob-foot">
      <button class="btn btn--primary btn--block btn--lg" :disabled="!canCompute" @click="compute">
        计算我的目标
      </button>
    </div>

    <BottomSheet :open="activitySheet" title="选择日常活动水平" @close="activitySheet = false">
      <div class="activity-list">
        <button
          v-for="(label, lvl) in ACTIVITY_LABELS"
          :key="lvl"
          class="activity-item"
          :class="{ 'activity-item--on': onboardingDraft.activityLevel === lvl }"
          @click="selectActivity(lvl as ActivityLevel)"
        >
          <div>
            <div class="ai-name">{{ label }}</div>
            <div class="ai-desc">{{ ACTIVITY_DESCRIPTIONS[lvl as ActivityLevel] }}</div>
          </div>
          <span class="ai-radio" :class="{ on: onboardingDraft.activityLevel === lvl }"></span>
        </button>
      </div>
    </BottomSheet>
  </div>
</template>

<style scoped>
.onboard {
  display: flex;
  flex-direction: column;
  min-height: 100dvh;
}
.ob-head {
  margin-bottom: 8px;
}
.ob-head h2 {
  font-size: 24px;
}
.form {
  flex: 1;
  margin-top: 12px;
  display: flex;
  flex-direction: column;
  gap: 20px;
}
.form > * {
  animation: fadeUp 0.45s ease both;
}
.form > *:nth-child(1) {
  animation-delay: 0.04s;
}
.form > *:nth-child(2) {
  animation-delay: 0.09s;
}
.form > *:nth-child(3) {
  animation-delay: 0.14s;
}
.form > *:nth-child(4) {
  animation-delay: 0.19s;
}
.form > *:nth-child(5) {
  animation-delay: 0.24s;
}
.form > *:nth-child(6) {
  animation-delay: 0.29s;
}
.field-block {
  display: flex;
  flex-direction: column;
}
.field-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 14px;
}
.chip-row {
  display: flex;
  gap: 10px;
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
.activity-btn {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 14px 16px;
  border-radius: var(--radius);
  background: var(--surface-2);
  text-align: left;
  width: 100%;
  transition: transform 0.15s ease, background 0.18s ease;
}
.activity-btn:active {
  transform: scale(0.985);
  background: var(--surface-3);
}
.activity-btn > span:first-child {
  font-weight: 700;
  font-size: 15px;
}
.activity-desc {
  flex: 1;
  font-size: 12.5px;
  color: var(--muted);
}
.chev {
  color: var(--faint);
  font-size: 22px;
}
.warn-box {
  background: var(--warn-soft);
  color: #9a6a14;
  padding: 12px 14px;
  border-radius: 12px;
  font-size: 13.5px;
  line-height: 1.6;
  display: flex;
  gap: 8px;
  align-items: flex-start;
}
.warn-ico {
  flex-shrink: 0;
}
.ob-foot {
  padding-top: 20px;
}
.activity-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding-bottom: 8px;
}
.activity-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 14px 16px;
  border-radius: 14px;
  background: var(--surface-2);
  border: 1.5px solid transparent;
  text-align: left;
}
.activity-item--on {
  border-color: var(--brand);
  background: var(--brand-soft);
}
.ai-name {
  font-weight: 700;
  font-size: 15px;
}
.ai-desc {
  font-size: 12.5px;
  color: var(--muted);
  margin-top: 2px;
}
.ai-radio {
  width: 20px;
  height: 20px;
  border-radius: 50%;
  border: 2px solid var(--faint);
  flex: none;
}
.ai-radio.on {
  border-color: var(--brand);
  background: radial-gradient(circle, var(--brand) 0 40%, transparent 45%);
}
</style>
