import { describe, it, expect } from 'vitest'
import { buildGoal, estimateGoal, autoProtectTarget } from '@/domain/calorie/goal'

describe('Goal targets', () => {
  const base = { sex: 'male' as const, age: 30, heightCm: 175, weightKg: 70, activityLevel: 'moderate' as const }

  it('lose ~15% deficit, rounded to 10', () => {
    const g = buildGoal({ ...base, type: 'lose' })
    // TDEE ≈ 2555.6, *0.85 = 2172.3 → 2170
    expect(g.dailyCalorieTarget).toBe(2170)
  })

  it('maintain = TDEE rounded', () => {
    const g = buildGoal({ ...base, type: 'maintain' })
    // 2555.6 → 2560
    expect(g.dailyCalorieTarget).toBe(2560)
  })

  it('gain ~10% surplus, rounded', () => {
    const g = buildGoal({ ...base, type: 'gain' })
    // 2555.6 * 1.1 = 2811.2 → 2810
    expect(g.dailyCalorieTarget).toBe(2810)
  })

  it('always rounds to nearest 10 (no fake precision)', () => {
    const g = buildGoal({ ...base, type: 'lose' })
    expect(g.dailyCalorieTarget % 10).toBe(0)
  })

  it('auto-protection never recommends below REE', () => {
    // Very light person: deficit could fall under REE
    const est = estimateGoal({ sex: 'female', age: 70, heightCm: 150, weightKg: 42, activityLevel: 'sedentary', type: 'lose' })
    // The recommended target must never fall below REE.
    expect(est.recommendedTarget).toBeGreaterThanOrEqual(Math.round(est.ree))
    expect(autoProtectTarget(est.rawTarget, est.ree)).toBeGreaterThanOrEqual(est.ree)
  })

  it('autoProtectTarget clamps a below-REE target up to REE', () => {
    expect(autoProtectTarget(800, 1000)).toBe(1000)
    expect(autoProtectTarget(1200, 1000)).toBe(1200)
  })

  it('preserves history via startDate (no endDate on active goal)', () => {
    const g = buildGoal({ ...base, type: 'lose' })
    expect(g.endDate).toBeUndefined()
    expect(g.source).toBe('system')
  })
})
