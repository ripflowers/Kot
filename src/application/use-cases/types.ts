import type {
  ActivityLevel,
  EntryType,
  GoalType,
  MealPresetItem,
  MealType,
  Sex
} from '@/domain/types'

export interface OnboardingInput {
  sex: Sex
  birthDate: string
  heightCm: number
  activityLevel: ActivityLevel
  goalType: GoalType
  weightKg: number
  targetWeightKg?: number
}

export interface UpdateProfileInput {
  sex?: Sex
  birthDate?: string
  heightCm?: number
  activityLevel?: ActivityLevel
}

export interface CreateGoalInput {
  type: GoalType
  /** When custom, the explicit target the user set. */
  dailyCalorieTarget: number
  targetWeightKg?: number
}

export interface AddMealEntryInput {
  date: string
  mealType: MealType
  entryType: EntryType
  foodId?: string
  foodName: string
  servingName?: string
  grams?: number
  quantity?: number
  kcal: number
  note?: string
}

export interface UpdateMealEntryInput {
  id: string
  mealType?: MealType
  foodName?: string
  servingName?: string
  grams?: number
  quantity?: number
  kcal?: number
  note?: string
}

export interface CreateFoodInput {
  name: string
  kcalPer100g?: number
  servings: Array<{ name: string; grams?: number; kcal: number }>
  favorite?: boolean
}

export interface UpdateFoodInput {
  id: string
  name?: string
  kcalPer100g?: number
  servings?: Array<{ name: string; grams?: number; kcal: number }>
  favorite?: boolean
}

export interface CreatePresetInput {
  name: string
  defaultMealType?: MealType
  items: MealPresetItem[]
}

export interface RecordWeightInput {
  date: string
  weightKg: number
}
