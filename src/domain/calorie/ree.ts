import type { Sex } from '../types'

export interface ReeInput {
  sex: Sex
  age: number
  heightCm: number
  weightKg: number
}

/**
 * Resting Energy Expenditure via Mifflin–St Jeor.
 * Internal naming uses REE (not the looser "BMR").
 *
 *   Male  : 10*weight + 6.25*height - 5*age + 5
 *   Female: 10*weight + 6.25*height - 5*age - 161
 */
export function calculateREE({ sex, age, heightCm, weightKg }: ReeInput): number {
  const base = 10 * weightKg + 6.25 * heightCm - 5 * age
  return sex === 'male' ? base + 5 : base - 161
}
