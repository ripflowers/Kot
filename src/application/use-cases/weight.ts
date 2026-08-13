import type { WeightEntry } from '@/domain/types'
import { weightRepo } from '@/infrastructure/db/repositories'
import { isFuture } from '@/utils/date'
import { uuid } from '@/utils/uuid'
import type { RecordWeightInput } from './types'

/**
 * Record (or update) today's official weight. One per day — re-recording the
 * same date updates the existing entry rather than adding a second.
 */
export async function recordWeight(input: RecordWeightInput): Promise<WeightEntry> {
  if (isFuture(input.date)) throw new Error('不能记录未来的体重')
  if (input.weightKg <= 0) throw new Error('体重必须大于 0')
  const now = Date.now()
  const entry: WeightEntry = {
    id: uuid(),
    date: input.date,
    weightKg: Math.round(input.weightKg * 10) / 10,
    createdAt: now,
    updatedAt: now
  }
  await weightRepo.upsert(entry)
  return entry
}

export async function getAllWeights(): Promise<WeightEntry[]> {
  return weightRepo.getAll()
}
