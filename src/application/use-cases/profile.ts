import type { Profile } from '@/domain/types'
import { db } from '@/infrastructure/db/database'
import { goalRepo, profileRepo, settingsRepo, weightRepo } from '@/infrastructure/db/repositories'
import { ensureBuiltinFoods, defaultSettings } from '@/infrastructure/foods/catalog'
import { buildGoal } from '@/domain/calorie/goal'
import { ageFromBirthDate, todayString } from '@/utils/date'
import { uuid } from '@/utils/uuid'
import type { OnboardingInput, UpdateProfileInput } from './types'

/**
 * InitializeApp: runs on every cold start. Idempotent. Loads the builtin food
 * catalog if needed and guarantees a settings row exists.
 */
export async function initializeApp(): Promise<{ firstLaunchCompleted: boolean }> {
  await ensureBuiltinFoods()
  const settings = await settingsRepo.get()
  if (!settings) {
    await settingsRepo.save(defaultSettings(Date.now()))
    return { firstLaunchCompleted: false }
  }
  return { firstLaunchCompleted: settings.firstLaunchCompleted }
}

/**
 * CompleteOnboarding: creates Profile + first Goal + first WeightEntry and
 * flips the first-launch flag. All in one transaction so a crash can't leave
 * a half-built profile.
 */
export async function completeOnboarding(input: OnboardingInput): Promise<void> {
  const now = Date.now()
  const age = ageFromBirthDate(input.birthDate)
  const profile: Profile = {
    id: 'current',
    sex: input.sex,
    birthDate: input.birthDate,
    heightCm: input.heightCm,
    activityLevel: input.activityLevel,
    createdAt: now,
    updatedAt: now
  }
  const goal = buildGoal({
    sex: input.sex,
    age,
    heightCm: input.heightCm,
    weightKg: input.weightKg,
    activityLevel: input.activityLevel,
    type: input.goalType,
    targetWeightKg: input.targetWeightKg
  })
  const weight = {
    id: uuid(),
    date: todayString(),
    weightKg: input.weightKg,
    createdAt: now,
    updatedAt: now
  }

  await db.transaction('rw', db.profiles, db.goals, db.weightEntries, db.settings, async () => {
    const settings = (await settingsRepo.get()) ?? defaultSettings(now)
    await profileRepo.save(profile)
    await goalRepo.add(goal)
    await weightRepo.upsert(weight)
    await settingsRepo.save({ ...settings, firstLaunchCompleted: true, updatedAt: now })
  })
}

export async function updateProfile(patch: UpdateProfileInput): Promise<Profile> {
  const existing = await profileRepo.get()
  if (!existing) throw new Error('Profile not found. Complete onboarding first.')
  const next: Profile = {
    ...existing,
    ...patch,
    updatedAt: Date.now()
  }
  await profileRepo.save(next)
  return next
}

export async function getProfile(): Promise<Profile | undefined> {
  return profileRepo.get()
}
