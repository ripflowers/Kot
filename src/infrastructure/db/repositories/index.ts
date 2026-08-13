import { db } from '../database'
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
 * Repository layer. Vue pages NEVER touch Dexie directly — they go through
 * use cases, which go through these repositories. This keeps a clean seam for
 * a future CloudRepository without rewriting the UI.
 *
 * Spec section 41.
 */

export const profileRepo = {
  async get(): Promise<Profile | undefined> {
    return db.profiles.get('current')
  },
  async save(p: Profile): Promise<void> {
    await db.profiles.put(p)
  }
}

export const goalRepo = {
  async getAll(): Promise<Goal[]> {
    return db.goals.toArray()
  },
  async getActive(date: string): Promise<Goal | undefined> {
    return db.goals
      .filter((g) => g.startDate <= date && (!g.endDate || g.endDate >= date))
      .reverse()
      .sortBy('startDate')
      .then((arr) => arr[0])
  },
  async add(g: Goal): Promise<void> {
    await db.goals.add(g)
  },
  async put(g: Goal): Promise<void> {
    await db.goals.put(g)
  },
  /** Supersede a goal: close it at `endDate` then insert the new one. */
  async supersede(oldId: string, endDate: string, next: Goal): Promise<void> {
    await db.transaction('rw', db.goals, async () => {
      const old = await db.goals.get(oldId)
      if (old) await db.goals.put({ ...old, endDate })
      await db.goals.add(next)
    })
  }
}

export const foodRepo = {
  async getAll(): Promise<Food[]> {
    return db.foods.toArray()
  },
  async get(id: string): Promise<Food | undefined> {
    return db.foods.get(id)
  },
  async getMany(ids: string[]): Promise<Food[]> {
    if (ids.length === 0) return []
    return db.foods.bulkGet(ids).then((r) => r.filter(Boolean) as Food[])
  },
  async add(f: Food): Promise<void> {
    await db.foods.add(f)
  },
  async put(f: Food): Promise<void> {
    await db.foods.put(f)
  },
  async bulkAdd(items: Food[]): Promise<void> {
    if (items.length) await db.foods.bulkAdd(items)
  },
  async delete(id: string): Promise<void> {
    await db.foods.delete(id)
  },
  async search(query: string, limit = 30): Promise<Food[]> {
    const q = query.trim().toLowerCase()
    if (!q) return db.foods.limit(limit).toArray()
    const all = await db.foods.toArray()
    return all
      .filter(
        (f) =>
          f.name.toLowerCase().includes(q) ||
          (f.aliases ?? []).some((a) => a.toLowerCase().includes(q))
      )
      .slice(0, limit)
  }
}

export const mealEntryRepo = {
  async get(id: string): Promise<MealEntry | undefined> {
    return db.mealEntries.get(id)
  },
  async findByDate(date: string): Promise<MealEntry[]> {
    return db.mealEntries.where('date').equals(date).sortBy('createdAt')
  },
  async findByDateAndMeal(date: string, mealType: MealEntry['mealType']): Promise<MealEntry[]> {
    return db.mealEntries.where('[date+mealType]').equals([date, mealType]).sortBy('createdAt')
  },
  async findByRange(start: string, end: string): Promise<MealEntry[]> {
    return db.mealEntries.where('date').between(start, end, true, true).toArray()
  },
  async add(e: MealEntry): Promise<void> {
    await db.mealEntries.add(e)
  },
  async put(e: MealEntry): Promise<void> {
    await db.mealEntries.put(e)
  },
  async delete(id: string): Promise<void> {
    await db.mealEntries.delete(id)
  },
  async deleteAll(): Promise<void> {
    await db.mealEntries.clear()
  }
}

export const weightRepo = {
  async getAll(): Promise<WeightEntry[]> {
    return db.weightEntries.toArray()
  },
  async getByDate(date: string): Promise<WeightEntry | undefined> {
    return db.weightEntries.where('date').equals(date).first()
  },
  async upsert(e: WeightEntry): Promise<void> {
    const existing = await db.weightEntries.where('date').equals(e.date).first()
    if (existing) {
      await db.weightEntries.put({ ...existing, weightKg: e.weightKg, updatedAt: e.updatedAt })
    } else {
      await db.weightEntries.add(e)
    }
  },
  async deleteAll(): Promise<void> {
    await db.weightEntries.clear()
  }
}

export const presetRepo = {
  async getAll(): Promise<MealPreset[]> {
    return db.mealPresets.toArray()
  },
  async add(p: MealPreset): Promise<void> {
    await db.mealPresets.add(p)
  },
  async delete(id: string): Promise<void> {
    await db.mealPresets.delete(id)
  }
}

export const settingsRepo = {
  async get(): Promise<Settings | undefined> {
    return db.settings.get('app')
  },
  async save(s: Settings): Promise<void> {
    await db.settings.put(s)
  }
}
