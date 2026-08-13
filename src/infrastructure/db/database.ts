import Dexie, { type Table } from 'dexie'
import type {
  Profile,
  Goal,
  Food,
  MealEntry,
  WeightEntry,
  MealPreset,
  Settings
} from '@/domain/types'

/**
 * Dexie v1 schema (frozen, spec section 14).
 *
 *   - `&date` on weightEntries enforces one official weight per day.
 *   - `[date+mealType]` compound index enables fast per-meal reads.
 *
 * Any future schema change MUST go through db.version(2) with a migration —
 * never wipe the user's IndexedDB on upgrade.
 */
export class CalorieDB extends Dexie {
  profiles!: Table<Profile, string>
  goals!: Table<Goal, string>
  foods!: Table<Food, string>
  mealEntries!: Table<MealEntry, string>
  weightEntries!: Table<WeightEntry, string>
  mealPresets!: Table<MealPreset, string>
  settings!: Table<Settings, string>

  constructor() {
    super('personal-calorie-pwa')
    this.version(1).stores({
      profiles: 'id',
      goals: 'id, startDate, endDate',
      foods: 'id, name, source, favorite',
      mealEntries: 'id, date, mealType, foodId, createdAt, [date+mealType]',
      weightEntries: 'id, &date, createdAt',
      mealPresets: 'id, name',
      settings: 'id'
    })
  }
}

export const db = new CalorieDB()
