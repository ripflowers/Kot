import type { Food, FoodServing, MealEntry, MealType } from '@/domain/types'
import { mealEntryRepo } from '@/infrastructure/db/repositories'
import { isFuture } from '@/utils/date'
import { uuid } from '@/utils/uuid'
import type { AddMealEntryInput, UpdateMealEntryInput } from './types'

/** Add a meal entry. Future dates are rejected. */
export async function addMealEntry(input: AddMealEntryInput): Promise<MealEntry> {
  if (isFuture(input.date)) throw new Error('不能记录未来的饮食')
  const now = Date.now()
  const entry: MealEntry = {
    id: uuid(),
    date: input.date,
    mealType: input.mealType,
    entryType: input.entryType,
    foodId: input.foodId,
    foodName: input.foodName,
    servingName: input.servingName,
    grams: input.grams,
    quantity: input.quantity,
    kcal: Math.round(input.kcal),
    note: input.note,
    createdAt: now,
    updatedAt: now
  }
  await mealEntryRepo.add(entry)
  return entry
}

export async function updateMealEntry(input: UpdateMealEntryInput): Promise<MealEntry> {
  const existing = await mealEntryRepo.get(input.id)
  if (!existing) throw new Error('记录不存在')
  const next: MealEntry = {
    ...existing,
    mealType: input.mealType ?? existing.mealType,
    foodName: input.foodName ?? existing.foodName,
    servingName: input.servingName ?? existing.servingName,
    grams: input.grams ?? existing.grams,
    quantity: input.quantity ?? existing.quantity,
    kcal: input.kcal != null ? Math.round(input.kcal) : existing.kcal,
    note: input.note !== undefined ? input.note : existing.note,
    updatedAt: Date.now()
  }
  await mealEntryRepo.put(next)
  return next
}

export async function deleteMealEntry(id: string): Promise<void> {
  await mealEntryRepo.delete(id)
}

/**
 * Build an AddMealEntryInput from a known Food + chosen serving. The food's
 * name/kcal are snapshotted into the entry so later catalog edits don't rewrite
 * history (spec section 9).
 */
export function buildFoodEntryInput(
  food: Food,
  serving: FoodServing,
  mealType: MealType,
  date: string,
  quantity = 1
): AddMealEntryInput {
  return {
    date,
    mealType,
    entryType: 'food',
    foodId: food.id,
    foodName: food.name,
    servingName: serving.name,
    grams: serving.grams,
    quantity,
    kcal: serving.kcal * quantity,
    note: undefined
  }
}
