import type { ActivityLevel, Goal, GoalType } from '../types'
import { GOAL_TDEE_FACTOR } from './config'
import { calculateREE, type ReeInput } from './ree'
import { calculateTDEE } from './tdee'
import { roundToNearest10 } from '../../utils/number'
import { todayString } from '../../utils/date'
import { uuid } from '../../utils/uuid'

export interface BuildGoalInput extends ReeInput {
  activityLevel: ActivityLevel
  type: GoalType
  targetWeightKg?: number
  startDate?: string
  source?: 'system' | 'custom'
}

export interface GoalEstimate {
  ree: number
  tdee: number
  /** Raw (unrounded) target before protection. */
  rawTarget: number
  /** Recommended target after auto-protection & rounding. */
  recommendedTarget: number
  /** True when auto-protection bumped the value above the deficit. */
  wasProtected: boolean
}

/**
 * Produce an estimate without persisting. Used for the onboarding preview
 * and the goal-edit "system suggestion".
 */
export function estimateGoal(input: BuildGoalInput): GoalEstimate {
  const ree = calculateREE(input)
  const tdee = calculateTDEE(ree, input.activityLevel)
  const rawTarget = tdee * GOAL_TDEE_FACTOR[input.type]
  const protectedTarget = Math.max(rawTarget, ree)
  return {
    ree,
    tdee,
    rawTarget,
    recommendedTarget: roundToNearest10(protectedTarget),
    wasProtected: protectedTarget > rawTarget
  }
}

/**
 * Automatic goal protection: the system never actively recommends an intake
 * target below the estimated resting energy need. Adults may still set a
 * lower custom value themselves (we surface a warning, we don't block).
 */
export function autoProtectTarget(calculatedTarget: number, estimatedRee: number): number {
  return Math.max(calculatedTarget, estimatedRee)
}

/** Build a fully-formed Goal entity (used at onboarding and on changes). */
export function buildGoal(input: BuildGoalInput): Goal {
  const est = estimateGoal(input)
  const now = Date.now()
  return {
    id: uuid(),
    type: input.type,
    startDate: input.startDate ?? todayString(),
    estimatedRee: Math.round(est.ree),
    estimatedTdee: Math.round(est.tdee),
    dailyCalorieTarget: est.recommendedTarget,
    targetWeightKg: input.targetWeightKg,
    source: input.source ?? 'system',
    createdAt: now
  }
}

/**
 * Pick the active goal for a given business date. Goals are historical:
 * a goal is active when startDate <= date and (no endDate or endDate >= date).
 */
export function goalForDate(goals: Goal[], date: string): Goal | null {
  const active = goals
    .filter((g) => g.startDate <= date && (!g.endDate || g.endDate >= date))
    .sort((a, b) => b.startDate.localeCompare(a.startDate))
  return active[0] ?? null
}

/** Daily target for a date, or null if no goal covers it. */
export function dailyTargetForDate(goals: Goal[], date: string): number | null {
  const g = goalForDate(goals, date)
  return g ? g.dailyCalorieTarget : null
}
