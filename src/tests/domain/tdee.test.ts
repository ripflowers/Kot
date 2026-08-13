import { describe, it, expect } from 'vitest'
import { calculateTDEE } from '@/domain/calorie/tdee'
import { ACTIVITY_FACTORS } from '@/domain/calorie/config'
import type { ActivityLevel } from '@/domain/types'

describe('TDEE across activity levels', () => {
  const levels: ActivityLevel[] = ['sedentary', 'light', 'moderate', 'high', 'veryHigh']
  const ree = 1600

  it('each level multiplies REE by its factor', () => {
    for (const lvl of levels) {
      const tdee = calculateTDEE(ree, lvl)
      expect(Math.round(tdee)).toBe(Math.round(ree * ACTIVITY_FACTORS[lvl]))
    }
  })

  it('monotonic with activity', () => {
    const values = levels.map((l) => calculateTDEE(ree, l))
    for (let i = 1; i < values.length; i++) {
      expect(values[i]).toBeGreaterThan(values[i - 1])
    }
  })
})
