import type { WeightEntry } from '../types'
import { addDays, daysBetween, diffDays, fromDateString } from '../../utils/date'

/** Most recent weight entry (by date, tie-break createdAt desc). */
export function latestWeight(entries: WeightEntry[]): WeightEntry | null {
  if (entries.length === 0) return null
  return [...entries].sort((a, b) => {
    if (a.date !== b.date) return b.date.localeCompare(a.date)
    return b.createdAt - a.createdAt
  })[0]
}

/** All weight entries whose date is within [date-6, date]. */
function windowEntries(entries: WeightEntry[], date: string, spanDays: number): WeightEntry[] {
  const start = addDays(date, -(spanDays - 1))
  return entries.filter((e) => e.date >= start && e.date <= date)
}

/**
 * 7-day moving average weight centered on `date`.
 * Requires at least 3 data points, otherwise returns null (data insufficient).
 */
export function weight7dAverage(entries: WeightEntry[], date: string): number | null {
  const w = windowEntries(entries, date, 7)
  if (w.length < 3) return null
  const avg = w.reduce((s, e) => s + e.weightKg, 0) / w.length
  return Math.round(avg * 10) / 10
}

export interface WeightTrendResult {
  current: number | null
  sevenDayAvg: number | null
  /** 30-day change = (recent 7d avg) - (previous 7d avg), in kg. */
  change30d: number | null
  /** Comparison of this 7d window vs the prior 7d window. */
  weeklyDelta: number | null
  sufficient: boolean
}

/**
 * Full weight trend for `date`.
 * Uses 7-day averages of the recent window vs the prior window to reduce
 * water-weight noise (spec section 31). Never predicts future weight.
 */
export function weightTrend(entries: WeightEntry[], date: string): WeightTrendResult {
  const cur = latestWeight(entries)
  const recent = weight7dAverage(entries, date)

  // "30-day change" compares the recent 7-day average to the 7-day average
  // from ~30 days ago (smooths water-weight noise, never predicts the future).
  const priorMonthEnd = addDays(date, -30)
  const priorMonth = weight7dAverage(entries, priorMonthEnd)
  // Weekly delta compares against the immediately previous 7-day window.
  const priorWeekEnd = addDays(date, -7)
  const priorWeek = weight7dAverage(entries, priorWeekEnd)

  let change30d: number | null = null
  let weeklyDelta: number | null = null
  if (recent != null && priorMonth != null) {
    change30d = Math.round((recent - priorMonth) * 10) / 10
  }
  if (recent != null && priorWeek != null) {
    weeklyDelta = Math.round((recent - priorWeek) * 10) / 10
  }

  const sufficient = recent != null

  return {
    current: cur ? cur.weightKg : null,
    sevenDayAvg: recent,
    change30d,
    weeklyDelta,
    sufficient
  }
}

/** Earliest recorded date among entries. */
export function earliestWeightDate(entries: WeightEntry[]): string | null {
  if (entries.length === 0) return null
  return entries.reduce((min, e) => (e.date < min ? e.date : min), entries[0].date)
}

/**
 * Daily weight series for charting over a date range [start, end].
 * Returns one point per day; value is null when no record that day.
 */
export interface WeightPoint {
  date: string
  weight: number | null
  sevenDayAvg: number | null
}

export function weightSeries(entries: WeightEntry[], start: string, end: string): WeightPoint[] {
  const byDate = new Map<string, number>()
  for (const e of entries) {
    // when multiple per day, keep the latest by createdAt
    const prev = byDate.get(e.date)
    if (prev == null || e.createdAt > (byDate.get(e.date + '#t') ?? 0)) {
      byDate.set(e.date, e.weightKg)
      byDate.set(e.date + '#t', e.createdAt)
    }
  }
  const days = daysBetween(start, end)
  return days.map((d) => ({
    date: d,
    weight: byDate.get(d) ?? null,
    sevenDayAvg: weight7dAverage(entries, d)
  }))
}

/** Helper exposed for tests: days since first record. */
export function daysSinceFirstRecord(entries: WeightEntry[], date: string): number {
  const first = earliestWeightDate(entries)
  return first ? diffDays(first, date) : 0
}

export function parseDate(s: string): Date {
  return fromDateString(s)
}
