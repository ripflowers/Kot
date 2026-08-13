import type {
  Food,
  Goal,
  MealEntry,
  MealPreset,
  Profile,
  Settings,
  WeightEntry
} from '@/domain/types'
import { db } from '@/infrastructure/db/database'
import {
  foodRepo,
  goalRepo,
  mealEntryRepo,
  presetRepo,
  profileRepo,
  settingsRepo,
  weightRepo
} from '@/infrastructure/db/repositories'
import { ensureBuiltinFoods } from '@/infrastructure/foods/catalog'

export const APP_VERSION = '1.0.0'

export interface ExportEnvelope {
  format: 'personal-health-pwa'
  schemaVersion: 1
  appVersion: string
  exportedAt: string
  data: {
    profiles: Profile[]
    goals: Goal[]
    foods: Food[]
    mealEntries: MealEntry[]
    weightEntries: WeightEntry[]
    mealPresets: MealPreset[]
    settings: Settings[]
  }
}

/** Export everything the user owns into a single portable JSON file. */
export async function exportData(): Promise<ExportEnvelope> {
  const [profiles, goals, foods, mealEntries, weightEntries, mealPresets, settings] =
    await Promise.all([
      profileRepo.get().then((p) => (p ? [p] : [])),
      goalRepo.getAll(),
      foodRepo.getAll(),
      mealEntryRepo.findByRange('0000-00-00', '9999-12-31'),
      weightRepo.getAll(),
      presetRepo.getAll(),
      settingsRepo.get().then((s) => (s ? [s] : []))
    ])
  return {
    format: 'personal-health-pwa',
    schemaVersion: 1,
    appVersion: APP_VERSION,
    exportedAt: new Date().toISOString(),
    data: { profiles, goals, foods, mealEntries, weightEntries, mealPresets, settings }
  }
}

export interface ImportResult {
  counts: Record<string, number>
}

/**
 * Full-restore import (spec section 48). The entire restore is transactional:
 * if anything fails, the old data is left untouched. The UI is responsible for
 * the secondary confirmation before calling this.
 */
export async function importData(raw: unknown): Promise<ImportResult> {
  const env = validateEnvelope(raw)
  await db.transaction(
    'rw',
    [db.profiles, db.goals, db.foods, db.mealEntries, db.weightEntries, db.mealPresets, db.settings],
    async () => {
      await Promise.all([
        db.profiles.clear(),
        db.goals.clear(),
        db.foods.clear(),
        db.mealEntries.clear(),
        db.weightEntries.clear(),
        db.mealPresets.clear(),
        db.settings.clear()
      ])
      if (env.data.profiles.length) await db.profiles.bulkPut(env.data.profiles as Profile[])
      if (env.data.goals.length) await db.goals.bulkPut(env.data.goals as Goal[])
      if (env.data.foods.length) await db.foods.bulkPut(env.data.foods as Food[])
      if (env.data.mealEntries.length)
        await db.mealEntries.bulkPut(env.data.mealEntries as MealEntry[])
      if (env.data.weightEntries.length)
        await db.weightEntries.bulkPut(env.data.weightEntries as WeightEntry[])
      if (env.data.mealPresets.length)
        await db.mealPresets.bulkPut(env.data.mealPresets as MealPreset[])
      if (env.data.settings.length) await db.settings.bulkPut(env.data.settings as Settings[])
    }
  )
  return {
    counts: {
      profiles: env.data.profiles.length,
      goals: env.data.goals.length,
      foods: env.data.foods.length,
      mealEntries: env.data.mealEntries.length,
      weightEntries: env.data.weightEntries.length,
      mealPresets: env.data.mealPresets.length,
      settings: env.data.settings.length
    }
  }
}

function validateEnvelope(raw: unknown): ExportEnvelope {
  if (typeof raw !== 'object' || raw === null) throw new Error('文件格式不正确')
  const obj = raw as Partial<ExportEnvelope>
  if (obj.format !== 'personal-health-pwa') throw new Error('不是本应用导出的数据')
  if (!obj.data || typeof obj.data !== 'object') throw new Error('数据内容缺失')
  const d = obj.data as Partial<ExportEnvelope['data']>
  const arrays: (keyof ExportEnvelope['data'])[] = [
    'profiles',
    'goals',
    'foods',
    'mealEntries',
    'weightEntries',
    'mealPresets',
    'settings'
  ]
  for (const key of arrays) {
    if (d[key] && !Array.isArray(d[key])) throw new Error(`字段 ${key} 格式错误`)
  }
  return {
    format: 'personal-health-pwa',
    schemaVersion: obj.schemaVersion ?? 1,
    appVersion: obj.appVersion ?? 'unknown',
    exportedAt: obj.exportedAt ?? new Date().toISOString(),
    data: {
      profiles: d.profiles ?? [],
      goals: d.goals ?? [],
      foods: d.foods ?? [],
      mealEntries: d.mealEntries ?? [],
      weightEntries: d.weightEntries ?? [],
      mealPresets: d.mealPresets ?? [],
      settings: d.settings ?? []
    }
  }
}

/** Clear ALL local data and re-seed the builtin catalog + settings. */
export async function resetApplication(): Promise<void> {
  await db.transaction(
    'rw',
    [db.profiles, db.goals, db.foods, db.mealEntries, db.weightEntries, db.mealPresets, db.settings],
    async () => {
      await Promise.all([
        db.profiles.clear(),
        db.goals.clear(),
        db.foods.clear(),
        db.mealEntries.clear(),
        db.weightEntries.clear(),
        db.mealPresets.clear(),
        db.settings.clear()
      ])
    }
  )
  await ensureBuiltinFoods()
}
