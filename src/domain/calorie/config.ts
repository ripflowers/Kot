import type { ActivityLevel, GoalType } from '../types'

/**
 * Activity multipliers (TDEE = REE * factor).
 * Must live in the domain layer, not the UI, so they can be tuned later
 * without touching components.
 */
export const ACTIVITY_FACTORS: Record<ActivityLevel, number> = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  high: 1.725,
  veryHigh: 1.9
}

/** Initial goal adjustment relative to TDEE. Conservative defaults. */
export const GOAL_TDEE_FACTOR: Record<GoalType, number> = {
  lose: 0.85, // ~15% deficit
  maintain: 1.0,
  gain: 1.1 // ~10% surplus
}

/** Human-readable activity labels (shown in UI, never the raw factor). */
export const ACTIVITY_LABELS: Record<ActivityLevel, string> = {
  sedentary: '久坐',
  light: '轻度活动',
  moderate: '中度活动',
  high: '高度活动',
  veryHigh: '极高活动'
}

export const ACTIVITY_DESCRIPTIONS: Record<ActivityLevel, string> = {
  sedentary: '大部分时间坐着，很少运动',
  light: '日常会走动，每周偶尔运动',
  moderate: '每周约 3～5 次规律运动',
  high: '经常训练或工作活动量明显较大',
  veryHigh: '高强度训练或高体力工作'
}

export const GOAL_LABELS: Record<GoalType, string> = {
  lose: '减脂',
  maintain: '保持',
  gain: '增重'
}
