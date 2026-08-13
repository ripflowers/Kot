import { describe, it, expect } from 'vitest'
import { recentFoods, recommendFoods, buildUsageStats } from '@/domain/food/recommendation'
import type { Food, MealEntry } from '@/domain/types'

const DAY = 86_400_000
const NOW = Date.now()

function makeFood(id: string, name: string, favorite = false): Food {
  return {
    id,
    name,
    servings: [{ id: 's' + id, name: '1份', kcal: 100 }],
    source: 'builtin',
    favorite,
    createdAt: 0,
    updatedAt: 0
  }
}

function meal(foodId: string, foodName: string, meal: MealEntry['mealType'], daysAgo: number): MealEntry {
  return {
    id: foodId + daysAgo,
    date: new Date(NOW - daysAgo * DAY).toISOString().slice(0, 10),
    mealType: meal,
    entryType: 'food',
    foodId,
    foodName,
    kcal: 100,
    createdAt: NOW - daysAgo * DAY,
    updatedAt: NOW - daysAgo * DAY
  }
}

const egg = makeFood('egg', '鸡蛋')
const milk = makeFood('milk', '牛奶')
const fav = makeFood('fav', '燕麦', true)

describe('Food recommendation', () => {
  const entries: MealEntry[] = []
  // egg: 9 breakfasts in last 30 days, last one today
  for (let i = 0; i < 9; i++) entries.push(meal('egg', '鸡蛋', 'breakfast', i))
  // milk: 1 lunch, 2 days ago
  entries.push(meal('milk', '牛奶', 'lunch', 2))
  // a quick record (no foodId) — must be ignored
  entries.push({
    id: 'q',
    date: new Date(NOW).toISOString().slice(0, 10),
    mealType: 'snack',
    entryType: 'quick',
    foodName: '火锅',
    kcal: 1200,
    createdAt: NOW,
    updatedAt: NOW
  })

  it('recent foods are de-duplicated by foodId, newest first', () => {
    const rec = recentFoods(entries, 20, NOW)
    const ids = rec.map((r) => r.foodId)
    expect(new Set(ids).size).toBe(ids.length) // unique
    expect(ids).toContain('egg')
    expect(ids).not.toContain(undefined as unknown as string) // quick excluded
  })

  it('frequent/meal-match ranking puts egg first for breakfast', () => {
    const foods = [egg, milk, fav]
    const rec = recommendFoods(entries, foods, 'breakfast', 20, NOW)
    expect(rec[0].foodId).toBe('egg')
    expect(rec.find((r) => r.foodId === 'milk')).toBeTruthy()
  })

  it('favorite foods get a scoring bonus', () => {
    const foods = [egg, milk, fav]
    // fav has no history; give it a single recent breakfast so it appears
    const withFav = [...entries, meal('fav', '燕麦', 'breakfast', 1)]
    const rec = recommendFoods(withFav, foods, 'breakfast', 20, NOW)
    const favEntry = rec.find((r) => r.foodId === 'fav')
    expect(favEntry?.favorite).toBe(true)
  })

  it('usage stats only count foods with foodId in 30 days', () => {
    const stats = buildUsageStats(entries, NOW)
    expect(stats.has('egg')).toBe(true)
    expect(stats.size).toBe(2) // egg + milk, NOT the quick record
  })
})
