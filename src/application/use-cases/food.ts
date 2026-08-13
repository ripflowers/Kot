import type { Food } from '@/domain/types'
import { foodRepo } from '@/infrastructure/db/repositories'
import { uuid } from '@/utils/uuid'
import type { CreateFoodInput, UpdateFoodInput } from './types'

/**
 * Create a custom food. Servings get generated ids. Builtin foods are never
 * created through this path (they come from the catalog loader).
 */
export async function createCustomFood(input: CreateFoodInput): Promise<Food> {
  const now = Date.now()
  const food: Food = {
    id: uuid(),
    name: input.name.trim(),
    kcalPer100g: input.kcalPer100g,
    servings: input.servings.map((s) => ({ id: uuid(), ...s })),
    source: 'custom',
    favorite: input.favorite ?? false,
    createdAt: now,
    updatedAt: now
  }
  await foodRepo.add(food)
  return food
}

export async function updateCustomFood(input: UpdateFoodInput): Promise<Food> {
  const existing = await foodRepo.get(input.id)
  if (!existing) throw new Error('食物不存在')
  if (existing.source !== 'custom') throw new Error('内置食物不可编辑')
  const now = Date.now()
  const next: Food = {
    ...existing,
    name: input.name?.trim() ?? existing.name,
    kcalPer100g: input.kcalPer100g ?? existing.kcalPer100g,
    servings: input.servings
      ? input.servings.map((s) => ({ id: uuid(), ...s }))
      : existing.servings,
    favorite: input.favorite ?? existing.favorite,
    updatedAt: now
  }
  await foodRepo.put(next)
  return next
}

export async function deleteCustomFood(id: string): Promise<void> {
  const existing = await foodRepo.get(id)
  if (!existing) return
  if (existing.source !== 'custom') throw new Error('内置食物不可删除')
  await foodRepo.delete(id)
}

export async function toggleFavorite(id: string): Promise<Food> {
  const existing = await foodRepo.get(id)
  if (!existing) throw new Error('食物不存在')
  const next = { ...existing, favorite: !existing.favorite, updatedAt: Date.now() }
  await foodRepo.put(next)
  return next
}

export async function getAllFoods(): Promise<Food[]> {
  return foodRepo.getAll()
}
