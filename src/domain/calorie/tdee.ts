import type { ActivityLevel } from '../types'
import { ACTIVITY_FACTORS } from './config'
import type { ReeInput } from './ree'
import { calculateREE } from './ree'

/** Total Daily Energy Expenditure = REE * activity factor. */
export function calculateTDEE(ree: number, activityLevel: ActivityLevel): number {
  return ree * ACTIVITY_FACTORS[activityLevel]
}

/** Convenience: TDEE directly from profile-like input. */
export function estimateTDEE(input: ReeInput & { activityLevel: ActivityLevel }): number {
  return calculateTDEE(calculateREE(input), input.activityLevel)
}
