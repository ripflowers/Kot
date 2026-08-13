import catalogJson from '@/data/foods.zh-CN.v1.json'
import type { Food, Settings } from '@/domain/types'
import { uuid } from '@/utils/uuid'
import { foodRepo, settingsRepo } from '../db/repositories'

export const BUILTIN_CATALOG_VERSION = catalogJson.version

/**
 * Ensure the builtin food catalog is loaded into IndexedDB exactly once.
 *
 * Upgrade rule (spec section 16-17): only `source: 'builtin'` data is ever
 * touched by catalog upgrades; a user's `custom` foods are NEVER overwritten.
 */
export async function ensureBuiltinFoods(): Promise<void> {
  const settings = await settingsRepo.get()
  const localVersion = settings?.builtinFoodCatalogVersion ?? 0
  if (localVersion >= BUILTIN_CATALOG_VERSION) return

  const existing = await foodRepo.getAll()
  const existingNames = new Set(
    existing.filter((f) => f.source === 'builtin').map((f) => f.name)
  )

  const toAdd: Food[] = []
  const now = Date.now()
  for (const item of catalogJson.foods as Array<{
    name: string
    aliases?: string[]
    kcalPer100g?: number
    servings: Array<{ name: string; grams?: number; kcal: number }>
  }>) {
    if (existingNames.has(item.name)) continue
    toAdd.push({
      id: uuid(),
      name: item.name,
      aliases: item.aliases,
      kcalPer100g: item.kcalPer100g,
      servings: item.servings.map((s) => ({ id: uuid(), ...s })),
      source: 'builtin',
      favorite: false,
      catalogVersion: BUILTIN_CATALOG_VERSION,
      createdAt: now,
      updatedAt: now
    })
  }
  if (toAdd.length) await foodRepo.bulkAdd(toAdd)

  const nextSettings = settings ?? defaultSettings(now)
  await settingsRepo.save({
    ...nextSettings,
    builtinFoodCatalogVersion: BUILTIN_CATALOG_VERSION,
    updatedAt: now
  })
}

export function defaultSettings(now: number): Settings {
  return {
    id: 'app',
    unitSystem: 'metric',
    calorieDisplayPrecision: 10,
    firstLaunchCompleted: false,
    builtinFoodCatalogVersion: 0,
    createdAt: now,
    updatedAt: now
  }
}
