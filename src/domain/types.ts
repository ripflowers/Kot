/**
 * Frozen MVP domain types (spec sections 6-13).
 * These are the single source of truth shared by domain, infrastructure,
 * application and UI layers.
 */

export type Sex = 'male' | 'female'

export type ActivityLevel =
  | 'sedentary'
  | 'light'
  | 'moderate'
  | 'high'
  | 'veryHigh'

export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack'

export type GoalType = 'lose' | 'maintain' | 'gain'

export type FoodSource = 'builtin' | 'custom'

export type EntryType = 'food' | 'quick'

export interface Profile {
  id: 'current'
  sex: Sex
  birthDate: string // YYYY-MM-DD
  heightCm: number
  activityLevel: ActivityLevel
  createdAt: number
  updatedAt: number
}

export interface Goal {
  id: string
  type: GoalType
  startDate: string // YYYY-MM-DD
  endDate?: string // YYYY-MM-DD, set when superseded
  estimatedRee: number
  estimatedTdee: number
  dailyCalorieTarget: number
  targetWeightKg?: number
  source: 'system' | 'custom'
  createdAt: number
}

export interface FoodServing {
  id: string
  name: string
  grams?: number
  kcal: number
}

export interface Food {
  id: string
  name: string
  aliases?: string[]
  kcalPer100g?: number
  servings: FoodServing[]
  source: FoodSource
  favorite: boolean
  catalogVersion?: number
  createdAt: number
  updatedAt: number
}

export interface MealEntry {
  id: string
  date: string // YYYY-MM-DD (business date)
  mealType: MealType
  entryType: EntryType
  foodId?: string
  foodName: string // snapshot — must never depend on live Food
  servingName?: string
  grams?: number
  quantity?: number
  kcal: number // snapshot
  note?: string
  createdAt: number // exact time
  updatedAt: number
}

export interface WeightEntry {
  id: string
  date: string // YYYY-MM-DD, UNIQUE per device
  weightKg: number
  createdAt: number
  updatedAt: number
}

export interface MealPresetItem {
  foodId?: string
  foodName: string
  servingName?: string
  grams?: number
  quantity?: number
  kcal: number
}

export interface MealPreset {
  id: string
  name: string
  defaultMealType?: MealType
  items: MealPresetItem[]
  createdAt: number
  updatedAt: number
}

export interface Settings {
  id: 'app'
  unitSystem: 'metric'
  calorieDisplayPrecision: 10
  firstLaunchCompleted: boolean
  pwaInstallPromptDismissed?: boolean
  builtinFoodCatalogVersion: number
  createdAt: number
  updatedAt: number
}

/** Input used to create a food during onboarding first record. */
export interface CreateFoodInput {
  name: string
  kcalPer100g?: number
  servings: Omit<FoodServing, 'id'>[]
  favorite?: boolean
}
