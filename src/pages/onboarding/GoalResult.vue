<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { onboardingDraft, draftBirthDate, resetDraft } from './draft'
import { estimateGoal } from '@/domain/calorie/goal'
import { GOAL_LABELS } from '@/domain/calorie/config'
import { completeOnboarding } from '@/application/use-cases/profile'
import { addToast } from '@/store'
import { appState } from '@/app/bootstrap'
import { formatKcal } from '@/utils/number'

const router = useRouter()

const est = computed(() =>
  estimateGoal({
    sex: onboardingDraft.sex,
    age: onboardingDraft.age ?? 30,
    heightCm: onboardingDraft.heightCm ?? 170,
    weightKg: onboardingDraft.weightKg ?? 65,
    activityLevel: onboardingDraft.activityLevel,
    type: onboardingDraft.type
  })
)

// Count-up reveal for the hero number.
const displayTarget = ref(0)
onMounted(() => {
  const target = est.value.recommendedTarget
  const duration = 900
  const start = performance.now()
  const tick = (now: number) => {
    const p = Math.min((now - start) / duration, 1)
    const eased = 1 - Math.pow(1 - p, 3)
    displayTarget.value = Math.round(target * eased)
    if (p < 1) requestAnimationFrame(tick)
  }
  requestAnimationFrame(tick)
})

async function start() {
  try {
    await completeOnboarding({
      sex: onboardingDraft.sex,
      birthDate: draftBirthDate(),
      heightCm: onboardingDraft.heightCm ?? 170,
      activityLevel: onboardingDraft.activityLevel,
      goalType: onboardingDraft.type,
      weightKg: onboardingDraft.weightKg ?? 65,
      targetWeightKg: onboardingDraft.targetWeightKg ?? undefined
    })
    appState.firstLaunchCompleted = true
    resetDraft()
    addToast('目标已生成，开始记录吧', { type: 'success' })
    router.replace('/')
  } catch (e) {
    addToast('创建失败，请重试', { type: 'error' })
  }
}
</script>

<template>
  <div class="page result">
    <div class="result-head">
      <h2>你的初始计划</h2>
      <p class="hint">这是根据你的基础信息计算的初始估算值，后续可以结合真实体重趋势调整。</p>
    </div>

    <div class="hero-card">
      <div class="hero-label">每日参考热量</div>
      <div class="hero-num mono">
        {{ formatKcal(displayTarget) }}<span class="hero-unit">kcal</span>
      </div>
      <div class="hero-sub">维持体重大约需要 {{ formatKcal(Math.round(est.tdee)) }} kcal / 天</div>

      <div class="hero-meta">
        <div class="meta-item">
          <span class="meta-k">当前目标</span>
          <span class="meta-v">{{ GOAL_LABELS[onboardingDraft.type] }}</span>
        </div>
        <div class="meta-item">
          <span class="meta-k">建议参考摄入</span>
          <span class="meta-v mono">{{ formatKcal(est.recommendedTarget) }} kcal / 天</span>
        </div>
      </div>
    </div>

    <transition name="fade">
      <div v-if="est.wasProtected" class="protect-note">
        <span class="protect-ico">🛡️</span>
        已为你保留一个安全底线：目标不低于基础能量消耗（约
        {{ formatKcal(Math.round(est.ree)) }} kcal），避免过低摄入。
      </div>
    </transition>

    <div class="result-foot">
      <button class="btn btn--ghost btn--block" @click="router.push('/onboarding')">修改资料</button>
      <button class="btn btn--primary btn--block btn--lg" @click="start">开始记录</button>
    </div>
  </div>
</template>

<style scoped>
.result {
  display: flex;
  flex-direction: column;
  min-height: 100dvh;
}
.result-head {
  margin-bottom: 18px;
}
.result-head h2 {
  font-size: 24px;
}
.hero-card {
  background: linear-gradient(150deg, var(--brand), var(--brand-strong));
  color: #fff;
  border-radius: var(--radius-lg);
  padding: 28px 24px 24px;
  box-shadow: 0 16px 40px rgba(15, 185, 143, 0.34);
  text-align: center;
  animation: fadeUp 0.5s ease both;
}
.hero-label {
  font-size: 14px;
  opacity: 0.9;
  font-weight: 600;
}
.hero-num {
  font-size: 64px;
  font-weight: 800;
  line-height: 1.1;
  margin-top: 6px;
  letter-spacing: -0.03em;
}
.hero-unit {
  font-size: 22px;
  font-weight: 600;
  margin-left: 6px;
  opacity: 0.92;
}
.hero-sub {
  font-size: 13.5px;
  opacity: 0.9;
  margin-top: 4px;
}
.hero-meta {
  display: flex;
  margin-top: 22px;
  border-top: 1px solid rgba(255, 255, 255, 0.25);
  padding-top: 16px;
  gap: 12px;
}
.meta-item {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.meta-item:first-child {
  border-right: 1px solid rgba(255, 255, 255, 0.25);
}
.meta-k {
  font-size: 12px;
  opacity: 0.85;
}
.meta-v {
  font-size: 16px;
  font-weight: 700;
}
.protect-note {
  margin-top: 16px;
  background: var(--brand-soft);
  color: var(--brand-deep);
  padding: 13px 15px;
  border-radius: 14px;
  font-size: 13.5px;
  line-height: 1.6;
  display: flex;
  gap: 8px;
  align-items: flex-start;
}
.protect-ico {
  flex-shrink: 0;
}
.result-foot {
  margin-top: auto;
  padding-top: 24px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}
</style>
