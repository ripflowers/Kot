import { describe, it, expect } from 'vitest'
import { calculateREE } from '@/domain/calorie/ree'

describe('REE (Mifflin–St Jeor)', () => {
  it('computes male REE', () => {
    // 10*70 + 6.25*175 - 5*30 + 5 = 1648.75
    const ree = calculateREE({ sex: 'male', age: 30, heightCm: 175, weightKg: 70 })
    expect(Math.round(ree)).toBe(1649)
  })

  it('computes female REE', () => {
    // 10*60 + 6.25*165 - 5*30 - 161 = 1320.25
    const ree = calculateREE({ sex: 'female', age: 30, heightCm: 165, weightKg: 60 })
    expect(Math.round(ree)).toBe(1320)
  })

  it('handles boundary ages', () => {
    const teen = calculateREE({ sex: 'male', age: 18, heightCm: 170, weightKg: 60 })
    const senior = calculateREE({ sex: 'male', age: 80, heightCm: 170, weightKg: 60 })
    expect(teen).toBeGreaterThan(0)
    expect(senior).toBeLessThan(teen)
  })
})
