import { reactive } from 'vue'
import type { ActivityLevel, GoalType, Sex } from '@/domain/types'

/** Shared draft between Onboarding and GoalResult (no router state needed). */
export const onboardingDraft = reactive({
  type: 'lose' as GoalType,
  sex: 'male' as Sex,
  age: 30 as number | null,
  heightCm: 170 as number | null,
  weightKg: 65 as number | null,
  targetWeightKg: null as number | null,
  activityLevel: 'moderate' as ActivityLevel
})

export function resetDraft(): void {
  onboardingDraft.type = 'lose'
  onboardingDraft.sex = 'male'
  onboardingDraft.age = 30
  onboardingDraft.heightCm = 170
  onboardingDraft.weightKg = 65
  onboardingDraft.targetWeightKg = null
  onboardingDraft.activityLevel = 'moderate'
}

/** Derive an approximate birth date from the entered age (stable for session). */
export function draftBirthDate(): string {
  const age = onboardingDraft.age ?? 30
  const year = new Date().getFullYear() - age
  return `${year}-06-15`
}
