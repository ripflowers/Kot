import type { Goal, MealEntry } from '../types'
import { dailyIntake } from './daily'
import { daysBetween, weekRange } from '../../utils/date'

export interface WeeklySummary {
  start: string
  end: string
  target: number | null
  intake: number
  remaining: number | null
  trackedDays: number
  totalDays: number
  /** Average over TRACKED days only (missing data is excluded). */
  averageIntake: number | null
  /** Average daily target over tracked days (null-safe). */
  averageTarget: number | null
  /** Days left in the week relative to today. */
  daysLeft: number
}

/**
 * Weekly calorie budget. The week is Mon..Sun. The target is the sum of each
 * day's active goal target, so changing a goal mid-week never rewrites history.
 */
export function weeklySummary(entries: MealEntry[], goals: Goal[], anchor: string): WeeklySummary {
  const { start, end } = weekRange(anchor)
  const days = daysBetween(start, end)

  let target: number | null = null
  let intake = 0
  let trackedDays = 0
  let targetSumTracked = 0
  let targetSumAll = 0

  for (const day of days) {
    const dayEntries = entries.filter((e) => e.date === day)
    intake += dailyIntake(dayEntries)

    const g = goals.find((g) => g.startDate <= day && (!g.endDate || g.endDate >= day))
    const dayTarget = g ? g.dailyCalorieTarget : null
    if (dayTarget != null) targetSumAll += dayTarget
    if (dayEntries.length > 0) {
      trackedDays++
      if (dayTarget != null) targetSumTracked += dayTarget
    }
  }

  if (targetSumAll > 0) target = targetSumAll
  const averageIntake = trackedDays > 0 ? intake / trackedDays : null
  const averageTarget = trackedDays > 0 && targetSumTracked > 0 ? targetSumTracked / trackedDays : null

  // days left relative to today
  const today = new Date()
  const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`
  let daysLeft = days.filter((d) => d >= todayStr).length
  if (daysLeft < 0) daysLeft = 0

  return {
    start,
    end,
    target,
    intake,
    remaining: target != null ? target - intake : null,
    trackedDays,
    totalDays: days.length,
    averageIntake,
    averageTarget,
    daysLeft
  }
}
