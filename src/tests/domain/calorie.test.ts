import { describe, it, expect } from 'vitest'
import { dailyIntake, dailySummary, dailyRemaining } from '@/domain/calorie/daily'
import { weeklySummary } from '@/domain/calorie/weekly'
import { goalForDate } from '@/domain/calorie/goal'
import type { MealEntry, Goal } from '@/domain/types'

function entry(date: string, kcal: number, meal: MealEntry['mealType'] = 'lunch'): MealEntry {
  return {
    id: Math.random().toString(36),
    date,
    mealType: meal,
    entryType: 'food',
    foodName: 'x',
    kcal,
    createdAt: Date.now(),
    updatedAt: Date.now()
  }
}

describe('Daily calories', () => {
  it('sums intake of the day', () => {
    const e = [entry('2026-08-11', 420, 'breakfast'), entry('2026-08-11', 650, 'lunch')]
    expect(dailyIntake(e)).toBe(1070)
  })

  it('no entries => intake 0 but tracked=false (missing != zero)', () => {
    const s = dailySummary('2026-08-11', [], 1800)
    expect(s.intake).toBe(0)
    expect(s.tracked).toBe(false)
    expect(s.remaining).toBe(1800)
  })

  it('remaining is target - intake and can be negative', () => {
    expect(dailyRemaining(1800, 2100)).toBe(-300)
    expect(dailyRemaining(1800, 1280)).toBe(520)
  })

  it('does not mix across dates', () => {
    const e = [entry('2026-08-11', 500), entry('2026-08-12', 800)]
    expect(dailyIntake(e.filter((x) => x.date === '2026-08-11'))).toBe(500)
  })
})

describe('Weekly calories — missing data is NOT zero', () => {
  const goal: Goal = {
    id: 'g1',
    type: 'maintain',
    startDate: '2026-08-01',
    estimatedRee: 1600,
    estimatedTdee: 2480,
    dailyCalorieTarget: 1800,
    source: 'system',
    createdAt: 0
  }

  it('averages only over tracked days', () => {
    // Mon..Sun, only Mon(1000) & Tue(1000) recorded; rest empty
    const days = ['2026-08-10', '2026-08-11', '2026-08-12', '2026-08-13', '2026-08-14', '2026-08-15', '2026-08-16']
    const entries = [entry(days[0], 1000), entry(days[1], 1000)]
    const w = weeklySummary(entries, [goal], '2026-08-16')
    // TARGET sums all 7 days * 1800 = 12600
    expect(w.target).toBe(12600)
    // average over tracked days only => 1000, NOT 2000/7 ≈ 286
    expect(w.averageIntake).toBe(1000)
    expect(w.trackedDays).toBe(2)
  })

  it('weekly remaining uses full weekly target', () => {
    const days = ['2026-08-10', '2026-08-11', '2026-08-12', '2026-08-13', '2026-08-14', '2026-08-15', '2026-08-16']
    const entries = days.map((d) => entry(d, 1800))
    const w = weeklySummary(entries, [goal], '2026-08-16')
    expect(w.intake).toBe(12600)
    expect(w.remaining).toBe(0)
  })

  it('goalForDate respects history boundaries', () => {
    const g2: Goal = { ...goal, id: 'g2', startDate: '2026-08-15', dailyCalorieTarget: 2000 }
    expect(goalForDate([goal, g2], '2026-08-14')?.dailyCalorieTarget).toBe(1800)
    expect(goalForDate([goal, g2], '2026-08-15')?.dailyCalorieTarget).toBe(2000)
  })
})
