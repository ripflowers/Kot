import type { MealPreset } from '@/domain/types'
import { presetRepo } from '@/infrastructure/db/repositories'
import { uuid } from '@/utils/uuid'
import type { CreatePresetInput } from './types'

/** Save the current meal as a reusable combo (降低记录成本, spec section 10.2/23). */
export async function createMealPreset(input: CreatePresetInput): Promise<MealPreset> {
  const now = Date.now()
  const preset: MealPreset = {
    id: uuid(),
    name: input.name.trim(),
    defaultMealType: input.defaultMealType,
    items: input.items,
    createdAt: now,
    updatedAt: now
  }
  await presetRepo.add(preset)
  return preset
}

export async function deleteMealPreset(id: string): Promise<void> {
  await presetRepo.delete(id)
}

export async function getAllPresets(): Promise<MealPreset[]> {
  return presetRepo.getAll()
}
