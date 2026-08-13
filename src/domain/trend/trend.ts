import type { Goal, MealEntry, WeightEntry } from '../types'
import { dailyTargetForDate } from '../calorie/goal'
import { dailyIntake } from '../calorie/daily'
import { weightSeries, type WeightPoint } from '../weight/weight'
import { daysBetween, lastNDays } from '../../utils/date'

export type TrendVerdict = 'stable' | 'over' | 'under' | 'unknown'

export interface CaloriePoint {
  date: string
  intake: number
  target: number | null
  tracked: boolean
}

export interface TrendSummary {
  period: number
  avgIntake: number | null
  avgTarget: number | null
  avgDiff: number | null
  trackedDays: number
  totalDays: number
  verdict: TrendVerdict
  /** Whether there is enough evidence to make any judgment (>= 5 tracked days). */
  sufficient: boolean
  calorieSeries: CaloriePoint[]
  weightSeries: WeightPoint[]
  weightCurrent: number | null
  weight7d: number | null
  weight30dChange: number | null
  // Record habit (fixed 14-day window per spec)
  recordHabit: {
    trackedDays: number
    totalDays: number
    rate: number
  }
}

const HABIT_WINDOW = 14

/**
 * Compute a trend summary for the trailing `period` days ending at `anchor`.
 *
 * Key correctness rules (spec sections 26-28, 32):
 *  - Missing days (no meal entries) are EXCLUDED from averages, never counted as 0.
 *  - A verdict is only emitted when trackedDays >= 5.
 */
export function computeTrend(
  entries: MealEntry[],
  weights: WeightEntry[],
  goals: Goal[],
  period: number,
  anchor: string
): TrendSummary {
  const days = lastNDays(period, anchor)

  const calorieSeries: CaloriePoint[] = []
  let intakeSumTracked = 0
  let targetSumTracked = 0
  let trackedDays = 0

  for (const day of days) {
    const dayEntries = entries.filter((e) => e.date === day)
    const intake = dailyIntake(dayEntries)
    const target = dailyTargetForDate(goals, day)
    const tracked = dayEntries.length > 0
    calorieSeries.push({ date: day, intake, target, tracked })
    if (tracked) {
      trackedDays++
      intakeSumTracked += intake
      if (target != null) targetSumTracked += target
    }
  }

  const avgIntake = trackedDays > 0 ? intakeSumTracked / trackedDays : null
  const avgTarget = trackedDays > 0 && targetSumTracked > 0 ? targetSumTracked / trackedDays : null
  const avgDiff = avgIntake != null && avgTarget != null ? avgIntake - avgTarget : null

  const sufficient = trackedDays >= 5
  let verdict: TrendVerdict = 'unknown'
  if (sufficient && avgIntake != null && avgTarget != null) {
    const ratio = avgIntake / avgTarget
    if (ratio > 1.1) verdict = 'over'
    else if (ratio < 0.9) verdict = 'under'
    else verdict = 'stable'
  }

  // Weight series over the period
  const wStart = days[0]
  const wEnd = days[days.length - 1]
  const wSeries = weightSeries(weights, wStart, wEnd)
  const withAvg = wSeries.filter((p) => p.sevenDayAvg != null)
  const weight7d = withAvg.length ? withAvg[withAvg.length - 1].sevenDayAvg : null
  const weightCurrentPoint = [...wSeries].reverse().find((p) => p.weight != null)
  const weightCurrent = weightCurrentPoint ? weightCurrentPoint.weight : null
  // 30-day change approximated: recent 7d avg - 7d avg ~30 days earlier
  let weight30dChange: number | null = null
  if (withAvg.length >= 2) {
    const recent = withAvg[withAvg.length - 1].sevenDayAvg as number
    // find an avg point ~30 days before (best effort)
    const idx = withAvg.length - 1 - Math.min(30, withAvg.length - 1)
    const older = withAvg[idx].sevenDayAvg as number
    if (recent != null && older != null) weight30dChange = Math.round((recent - older) * 10) / 10
  }

  // 14-day record habit
  const habitDays = daysBetween(...lastNDaysRange(HABIT_WINDOW, anchor))
  let habitTracked = 0
  for (const d of habitDays) {
    if (entries.some((e) => e.date === d)) habitTracked++
  }

  return {
    period,
    avgIntake: avgIntake != null ? Math.round(avgIntake) : null,
    avgTarget: avgTarget != null ? Math.round(avgTarget) : null,
    avgDiff: avgDiff != null ? Math.round(avgDiff) : null,
    trackedDays,
    totalDays: days.length,
    verdict,
    sufficient,
    calorieSeries,
    weightSeries: wSeries,
    weightCurrent,
    weight7d,
    weight30dChange,
    recordHabit: {
      trackedDays: habitTracked,
      totalDays: HABIT_WINDOW,
      rate: Math.round((habitTracked / HABIT_WINDOW) * 100)
    }
  }
}

function lastNDaysRange(n: number, anchor: string): [string, string] {
  const arr = lastNDays(n, anchor)
  return [arr[0], arr[arr.length - 1]]
}
