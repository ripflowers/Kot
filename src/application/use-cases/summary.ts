import type { Goal, MealEntry, MealType } from '@/domain/types'
import { mealEntryRepo, goalRepo, weightRepo } from '@/infrastructure/db/repositories'
import { dailySummary, dailyIntake, type DailySummary } from '@/domain/calorie/daily'
import { weeklySummary, type WeeklySummary } from '@/domain/calorie/weekly'
import { dailyTargetForDate, goalForDate } from '@/domain/calorie/goal'
import { weightTrend, type WeightTrendResult } from '@/domain/weight/weight'
import { computeTrend, type TrendSummary } from '@/domain/trend/trend'
export type { TrendSummary }
import { daysBetween, todayString, MEAL_ORDER } from '@/utils/date'

export interface TodaySummary {
  date: string
  daily: DailySummary
  weekly: WeeklySummary
  weight: WeightTrendResult
  completion: { recordedMeals: MealType[]; completed: boolean }
  goal: Goal | null
  entries: MealEntry[]
}

export async function getTodaySummary(date: string = todayString()): Promise<TodaySummary> {
  const [entries, goals, weights] = await Promise.all([
    mealEntryRepo.findByDate(date),
    goalRepo.getAll(),
    weightRepo.getAll()
  ])
  const target = dailyTargetForDate(goals, date)
  const daily = dailySummary(date, entries, target)
  const weekly = weeklySummary(entries, goals, date)
  const wt = weightTrend(weights, date)

  const recordedMeals = MEAL_ORDER.filter((m) => daily.mealCounts[m] > 0)
  const completed =
    daily.mealCounts.breakfast > 0 &&
    daily.mealCounts.lunch > 0 &&
    daily.mealCounts.dinner > 0

  const goal = goalForDate(goals, date)
  return { date, daily, weekly, weight: wt, completion: { recordedMeals, completed }, goal, entries }
}

export interface WeekDayPoint {
  date: string
  intake: number
  target: number | null
  tracked: boolean
}

export interface WeekSummaryResult {
  weekly: WeeklySummary
  days: WeekDayPoint[]
}

export async function getWeekSummary(anchor: string = todayString()): Promise<WeekSummaryResult> {
  const [entries, goals] = await Promise.all([
    mealEntryRepo.findByRange(weeklySummary([], [], anchor).start, weeklySummary([], [], anchor).end),
    goalRepo.getAll()
  ])
  const weekly = weeklySummary(entries, goals, anchor)
  const days: WeekDayPoint[] = daysBetween(weekly.start, weekly.end).map((d) => {
    const de = entries.filter((e) => e.date === d)
    return {
      date: d,
      intake: dailyIntake(de),
      target: dailyTargetForDate(goals, d),
      tracked: de.length > 0
    }
  })
  return { weekly, days }
}

export async function getTrendSummary(
  period: number,
  anchor: string = todayString()
): Promise<TrendSummary> {
  const [entries, weights, goals] = await Promise.all([
    mealEntryRepo.findByRange(
      // computeTrend only needs the trailing window; fetch a bit wider for safety
      subtractDays(anchor, period - 1),
      anchor
    ),
    weightRepo.getAll(),
    goalRepo.getAll()
  ])
  return computeTrend(entries, weights, goals, period, anchor)
}

function subtractDays(date: string, n: number): string {
  const d = new Date(date)
  d.setDate(d.getDate() - n)
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}
