/**
 * All system-recommended calories are rounded to the nearest 10 kcal.
 * We deliberately avoid fake precision like "1817 kcal".
 */
export function roundToNearest10(value: number): number {
  return Math.round(value / 10) * 10
}

/** Round to a given precision (default 10). */
export function roundTo(value: number, step = 10): number {
  return Math.round(value / step) * step
}

/** Clamp a number into [min, max]. */
export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

/**
 * Format a number with thousands separators for display.
 * e.g. 1820 -> "1,820"
 */
export function formatKcal(value: number): string {
  return Math.round(value).toLocaleString('en-US')
}

/**
 * Format weight with up to 1 decimal, trimming trailing .0 is kept for
 * stability (69.0 is clearer than 69 for a weight field).
 */
export function formatWeight(kg: number): string {
  return kg.toFixed(1)
}

/** Signed delta string, e.g. -1.4 -> "−1.4", 0.3 -> "+0.3". */
export function formatSigned(value: number, digits = 1): string {
  const fixed = Math.abs(value).toFixed(digits)
  if (value > 0) return `+${fixed}`
  if (value < 0) return `−${fixed}`
  return fixed
}
