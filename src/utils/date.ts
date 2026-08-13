/**
 * Date handling is one of the easiest places to introduce bugs in a
 * Local-first app. We use TWO distinct time concepts:
 *
 *  1. Business date  : "YYYY-MM-DD" in the USER's local timezone.
 *                      Used for "which day does breakfast belong to",
 *                      weight, week stats, trends.
 *  2. Exact time     : number (Unix ms) for sorting / recency / edit time.
 *
 * We never use a UTC date string to decide the user's "today".
 */

const WEEKDAY_CN = ['日', '一', '二', '三', '四', '五', '六']

/** Current business date (local timezone) as "YYYY-MM-DD". */
export function todayString(now: Date = new Date()): string {
  return toDateString(now)
}

/** Convert a Date to a local "YYYY-MM-DD" string. */
export function toDateString(date: Date): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

/** Parse "YYYY-MM-DD" into a Date at LOCAL midnight. */
export function fromDateString(s: string): Date {
  const [y, m, d] = s.split('-').map(Number)
  return new Date(y, m - 1, d)
}

/** Today at local midnight. */
export function startOfToday(): Date {
  const n = new Date()
  return new Date(n.getFullYear(), n.getMonth(), n.getDate())
}

/** Add n days to a "YYYY-MM-DD" string. */
export function addDays(dateStr: string, n: number): string {
  const d = fromDateString(dateStr)
  d.setDate(d.getDate() + n)
  return toDateString(d)
}

/** Difference in whole days between two "YYYY-MM-DD" strings (b - a). */
export function diffDays(a: string, b: string): number {
  const ms = fromDateString(b).getTime() - fromDateString(a).getTime()
  return Math.round(ms / 86_400_000)
}

/** True if the given business date is strictly after today. */
export function isFuture(dateStr: string, now: Date = new Date()): boolean {
  return dateStr > todayString(now)
}

/** Friendly display: "8月11日" */
export function formatMonthDay(dateStr: string): string {
  const d = fromDateString(dateStr)
  return `${d.getMonth() + 1}月${d.getDate()}日`
}

/** Friendly display with weekday: "8月11日 周二" */
export function formatWithWeekday(dateStr: string): string {
  const d = fromDateString(dateStr)
  return `${d.getMonth() + 1}月${d.getDate()}日 周${WEEKDAY_CN[d.getDay()]}`
}

/** Short weekday label: "周二" */
export function weekdayLabel(dateStr: string): string {
  return `周${WEEKDAY_CN[fromDateString(dateStr).getDay()]}`
}

/** The most recent N business dates ending today (inclusive), oldest first. */
export function lastNDays(n: number, endDate: string = todayString()): string[] {
  const out: string[] = []
  for (let i = n - 1; i >= 0; i--) {
    out.push(addDays(endDate, -i))
  }
  return out
}

/** The 7-day window (Mon..Sun) that contains the given date. */
export function weekRange(dateStr: string): { start: string; end: string } {
  const d = fromDateString(dateStr)
  const day = d.getDay() // 0=Sun..6=Sat
  const offsetToMonday = day === 0 ? -6 : 1 - day
  const start = addDays(dateStr, offsetToMonday)
  const end = addDays(start, 6)
  return { start, end }
}

/** Inclusive list of "YYYY-MM-DD" between start and end. */
export function daysBetween(start: string, end: string): string[] {
  const out: string[] = []
  let cur = start
  while (cur <= end) {
    out.push(cur)
    cur = addDays(cur, 1)
  }
  return out
}

/** Age in whole years given a birth date string. */
export function ageFromBirthDate(birthDate: string, now: Date = new Date()): number {
  const b = fromDateString(birthDate)
  let age = now.getFullYear() - b.getFullYear()
  const m = now.getMonth() - b.getMonth()
  if (m < 0 || (m === 0 && now.getDate() < b.getDate())) age--
  return age
}

/** Determine meal type from current local time (spec section 14). */
export function suggestedMealType(now: Date = new Date()): MealType {
  const h = now.getHours()
  const m = now.getMinutes()
  const t = h + m / 60
  if (t >= 6 && t < 10.5) return 'breakfast'
  if (t >= 10.5 && t < 15) return 'lunch'
  if (t >= 15 && t < 17) return 'snack'
  if (t >= 17 && t < 22) return 'dinner'
  return 'snack'
}

/** Meal type display names. */
export const MEAL_LABELS: Record<MealType, string> = {
  breakfast: '早餐',
  lunch: '午餐',
  dinner: '晚餐',
  snack: '加餐'
}

export const MEAL_ORDER: MealType[] = ['breakfast', 'lunch', 'dinner', 'snack']

// Re-declared here to avoid a circular import with domain types at runtime;
// the value is identical to the domain MealType union.
export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack'
