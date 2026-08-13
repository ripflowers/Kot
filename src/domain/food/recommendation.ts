import type { Food, MealEntry, MealType } from '../types'

const THIRTY_DAYS = 30 * 86_400_000

interface UsageStat {
  foodId: string
  useCount: number
  lastUsedAt: number
  mealCounts: Record<MealType, number>
}

/**
 * Build per-food usage stats from the last 30 days of meal entries.
 * Only entries linked to a real food (foodId present) count — quick kcal
 * records are not "foods" and are excluded.
 */
export function buildUsageStats(entries: MealEntry[], now: number = Date.now()): Map<string, UsageStat> {
  const since = now - THIRTY_DAYS
  const map = new Map<string, UsageStat>()
  for (const e of entries) {
    if (!e.foodId) continue
    if (e.createdAt < since) continue
    let stat = map.get(e.foodId)
    if (!stat) {
      stat = {
        foodId: e.foodId,
        useCount: 0,
        lastUsedAt: 0,
        mealCounts: { breakfast: 0, lunch: 0, dinner: 0, snack: 0 }
      }
      map.set(e.foodId, stat)
    }
    stat.useCount++
    stat.mealCounts[e.mealType]++
    if (e.createdAt > stat.lastUsedAt) stat.lastUsedAt = e.createdAt
  }
  return map
}

export interface RecentFoodView {
  foodId: string
  foodName: string
  servingName?: string
  kcal: number
  lastUsedAt: number
}

/**
 * "最近吃过" — de-duplicated by foodId, most recent first, top N.
 * This is what the Add-Food page shows by default.
 */
export function recentFoods(entries: MealEntry[], limit = 20, now: number = Date.now()): RecentFoodView[] {
  const since = now - THIRTY_DAYS
  const best = new Map<string, RecentFoodView>()
  for (const e of entries) {
    if (!e.foodId) continue
    if (e.createdAt < since) continue
    const existing = best.get(e.foodId)
    if (!existing || e.createdAt > existing.lastUsedAt) {
      best.set(e.foodId, {
        foodId: e.foodId,
        foodName: e.foodName,
        servingName: e.servingName,
        kcal: e.kcal,
        lastUsedAt: e.createdAt
      })
    }
  }
  return [...best.values()].sort((a, b) => b.lastUsedAt - a.lastUsedAt).slice(0, limit)
}

export interface RecommendedFoodView {
  foodId: string
  foodName: string
  favorite: boolean
  score: number
  useCount: number
  lastUsedAt: number
}

function recencyScore(daysAgo: number): number {
  if (daysAgo <= 0) return 5
  if (daysAgo <= 3) return 4
  if (daysAgo <= 7) return 3
  if (daysAgo <= 14) return 2
  return 1
}

/**
 * Personalized "常吃" ranking. No AI, no stored counters — recomputed live
 * from meal history each time the Add-Food page opens.
 *
 *   score = frequency + recency + mealMatch + favorite
 */
export function recommendFoods(
  entries: MealEntry[],
  foods: Food[],
  mealType: MealType,
  limit = 20,
  now: number = Date.now()
): RecommendedFoodView[] {
  const stats = buildUsageStats(entries, now)
  if (stats.size === 0) return []
  const foodMap = new Map(foods.map((f) => [f.id, f]))
  const dayMs = 86_400_000

  const scored: RecommendedFoodView[] = []
  for (const stat of stats.values()) {
    const food = foodMap.get(stat.foodId)
    if (!food) continue
    const frequencyScore = Math.min(stat.useCount, 10)
    const daysAgo = Math.floor((now - stat.lastUsedAt) / dayMs)
    const recency = recencyScore(daysAgo)
    const mealMatch = Math.min(stat.mealCounts[mealType] * 2, 10)
    const favoriteBonus = food.favorite ? 3 : 0
    const score = frequencyScore + recency + mealMatch + favoriteBonus
    scored.push({
      foodId: food.id,
      foodName: food.name,
      favorite: food.favorite,
      score,
      useCount: stat.useCount,
      lastUsedAt: stat.lastUsedAt
    })
  }
  return scored.sort((a, b) => b.score - a.score).slice(0, limit)
}
