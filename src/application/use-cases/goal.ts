import type { Goal, GoalType } from '@/domain/types'
import { profileRepo, goalRepo, weightRepo } from '@/infrastructure/db/repositories'
import { buildGoal, estimateGoal, goalForDate } from '@/domain/calorie/goal'
import { latestWeight } from '@/domain/weight/weight'
import { ageFromBirthDate, addDays, todayString } from '@/utils/date'
import { roundToNearest10 } from '@/utils/number'
import type { CreateGoalInput } from './types'

/** The active goal covering a given business date (defaults to today). */
export async function getActiveGoal(date: string = todayString()): Promise<Goal | null> {
  const goals = await goalRepo.getAll()
  return goalForDate(goals, date)
}

/** System-suggested estimate for a goal type, using the profile + latest weight. */
export async function getGoalSuggestion(type: GoalType): Promise<{
  ree: number
  tdee: number
  recommendedTarget: number
}> {
  const profile = await profileRepo.get()
  if (!profile) throw new Error('Profile not found.')
  const weights = await weightRepo.getAll()
  const latest = latestWeight(weights)
  const age = ageFromBirthDate(profile.birthDate)
  const estimate = estimateGoal({
    sex: profile.sex,
    age,
    heightCm: profile.heightCm,
    weightKg: latest ? latest.weightKg : 60,
    activityLevel: profile.activityLevel,
    type
  })
  return {
    ree: Math.round(estimate.ree),
    tdee: Math.round(estimate.tdee),
    recommendedTarget: estimate.recommendedTarget
  }
}

/**
 * Update the goal. The previous active goal is closed (endDate = yesterday)
 * and a new one starts today — history stays intact (spec section 7).
 */
export async function updateGoal(input: CreateGoalInput): Promise<Goal> {
  const profile = await profileRepo.get()
  if (!profile) throw new Error('Profile not found.')
  const weights = await weightRepo.getAll()
  const latest = latestWeight(weights)
  const age = ageFromBirthDate(profile.birthDate)

  const goal = buildGoal({
    sex: profile.sex,
    age,
    heightCm: profile.heightCm,
    weightKg: latest ? latest.weightKg : 60,
    activityLevel: profile.activityLevel,
    type: input.type,
    targetWeightKg: input.targetWeightKg,
    startDate: todayString(),
    source: 'custom'
  })
  goal.dailyCalorieTarget = roundToNearest10(input.dailyCalorieTarget)

  const goals = await goalRepo.getAll()
  const active = goalForDate(goals, todayString())
  if (active) {
    await goalRepo.supersede(active.id, addDays(todayString(), -1), goal)
  } else {
    await goalRepo.add(goal)
  }
  return goal
}
