import { describe, it, expect } from 'vitest'
import { weight7dAverage, weightTrend, latestWeight } from '@/domain/weight/weight'
import type { WeightEntry } from '@/domain/types'

function w(date: string, weightKg: number, createdAt = 0): WeightEntry {
  return { id: date + weightKg, date, weightKg, createdAt, updatedAt: createdAt }
}

describe('Weight moving average & trend', () => {
  it('requires >= 3 points, else returns null', () => {
    const few = [w('2026-08-10', 70), w('2026-08-12', 69.6)]
    expect(weight7dAverage(few, '2026-08-12')).toBeNull()
  })

  it('7-day average over a window', () => {
    const entries = [
      w('2026-08-10', 70),
      w('2026-08-11', 69.8),
      w('2026-08-12', 69.6),
      w('2026-08-13', 69.4)
    ]
    const avg = weight7dAverage(entries, '2026-08-13')
    expect(avg).not.toBeNull()
    expect(avg).toBeCloseTo((70 + 69.8 + 69.6 + 69.4) / 4, 1)
  })

  it('ignores missing dates within window (uses available points)', () => {
    const entries = [
      w('2026-08-07', 72),
      w('2026-08-10', 70),
      w('2026-08-12', 69),
      w('2026-08-13', 68.8)
    ]
    // window 08-07..08-13 has 4 points => sufficient
    const avg = weight7dAverage(entries, '2026-08-13')
    expect(avg).not.toBeNull()
  })

  it('30-day change = recent 7d avg − prior 7d avg', () => {
    const entries: WeightEntry[] = []
    // prior window ~30 days ago: heavier
    for (let i = 0; i < 7; i++) entries.push(w(`2026-07-14`, 72 - i * 0.05))
    // recent window: lighter
    for (let i = 0; i < 7; i++) entries.push(w(`2026-08-13`, 69 - i * 0.05))
    const trend = weightTrend(entries, '2026-08-13')
    expect(trend.change30d).not.toBeNull()
    expect(trend.change30d!).toBeLessThan(0) // lost weight
  })

  it('latestWeight picks most recent', () => {
    const entries = [w('2026-08-10', 70, 1), w('2026-08-13', 69, 3), w('2026-08-12', 71, 2)]
    expect(latestWeight(entries)?.date).toBe('2026-08-13')
  })
})
