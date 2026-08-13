import type { MealEntry, MealType } from '../types'
import { MEAL_ORDER } from '../../utils/date'

/**
 * Sum of kcal for a set of meal entries. Purely additive over the snapshot
 * `kcal` field — never re-derived from Food.
 */
export function dailyIntake(entries: MealEntry[]): number {
  return entries.reduce((sum, e) => sum + e.kcal, 0)
}

/** Remaining calories = target - intake. May be negative (over target). */
export function dailyRemaining(target: number | null, intake: number): number | null {
  if (target == null) return null
  return target - intake
}

/** Per-meal kcal totals for a day's entries. */
export function mealTotals(entries: MealEntry[]): Record<MealType, number> {
  const totals = {
    breakfast: 0,
    lunch: 0,
    dinner: 0,
    snack: 0
  } as Record<MealType, number>
  for (const e of entries) totals[e.mealType] += e.kcal
  return totals
}

export interface DailySummary {
  date: string
  intake: number
  target: number | null
  remaining: number | null
  /** True when there is at least one record. Critical: no data != 0 kcal. */
  tracked: boolean
  mealTotals: Record<MealType, number>
  mealCounts: Record<MealType, number>
}

export function dailySummary(date: string, entries: MealEntry[], target: number | null): DailySummary {
  const intake = dailyIntake(entries)
  return {
    date,
    intake,
    target,
    remaining: dailyRemaining(target, intake),
    tracked: entries.length > 0,
    mealTotals: mealTotals(entries),
    mealCounts: MEAL_ORDER.reduce((acc, m) => {
      acc[m] = entries.filter((e) => e.mealType === m).length
      return acc
    }, {} as Record<MealType, number>)
  }
}
