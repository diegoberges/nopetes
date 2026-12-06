import { t } from '../i18n'

/** Carbohydrate strategy: grams per hour, taken every 30 or 60 minutes. The takes are not
 * stored: they follow the plan's clock, so a change of pace moves them along the route. */

export type IntakeEvery = 30 | 60

export const INTAKE_EVERY_OPTIONS: readonly IntakeEvery[] = [30, 60]

export interface NutritionPlan {
  /** Grams of carbohydrate per hour, or null when no strategy is set. */
  carbsPerHour: number | null
  everyMin: IntakeEvery
  /** A salt tablet every hour, with the carbohydrate take that falls then (or on its own). */
  saltEveryHour: boolean
}

export const DEFAULT_NUTRITION: NutritionPlan = { carbsPerHour: null, everyMin: 30, saltEveryHour: false }

export interface Intake {
  /** 1 for the first carbohydrate take, 2 for the second…; 0 for a salt-only take. */
  index: number
  /** Elapsed seconds from the start. */
  seconds: number
  /** Where on the route it falls, meters. */
  distance: number
  /** Grams of carbohydrate; 0 for a salt-only take. */
  grams: number
  /** A salt tablet goes with this take. */
  salt: boolean
}

/** A take this close to the finish is left out: you eat after crossing the line. */
const FINISH_MARGIN_SECONDS = 10 * 60

/** Grams in each take: the hourly amount split over the takes in an hour. */
export function gramsPerIntake({
  carbsPerHour,
  everyMin,
}: Pick<NutritionPlan, 'carbsPerHour' | 'everyMin'>): number {
  return carbsPerHour === null ? 0 : Math.round((carbsPerHour * everyMin) / 60)
}

/** The takes along the race: carbohydrate every `everyMin` and, when asked, a salt tablet every
 * hour (on the same take when both fall together), placed on the route by the plan's clock.
 * Empty without a strategy or without a timed plan. */
export function intakesAlong(
  nutrition: NutritionPlan,
  totalSeconds: number | null,
  distanceAt: (seconds: number) => number | null,
): Intake[] {
  const grams = gramsPerIntake(nutrition)
  const salt = nutrition.saltEveryHour
  if ((grams <= 0 && !salt) || totalSeconds === null || totalSeconds <= 0) return []
  // Carbs every interval, salt every hour: walk the finer of the two steps.
  const step = (grams > 0 ? nutrition.everyMin : 60) * 60
  const out: Intake[] = []
  let carbIndex = 0
  for (let k = 1; k * step <= totalSeconds - FINISH_MARGIN_SECONDS; k++) {
    const seconds = k * step
    const withSalt = salt && seconds % 3600 === 0
    if (grams <= 0 && !withSalt) continue
    const distance = distanceAt(seconds)
    if (distance === null) return []
    if (grams > 0) carbIndex++
    out.push({
      index: grams > 0 ? carbIndex : 0,
      seconds,
      distance,
      grams: Math.max(grams, 0),
      salt: withSalt,
    })
  }
  return out
}

/** "Toma 2 · 30 g de hidratos + sal", "Toma 1 · 30 g de hidratos" or "Pastilla de sal". */
export function intakeLabel(take: { index: number; grams: number; salt: boolean }): string {
  if (take.grams <= 0) return t('Pastilla de sal')
  const carbs = `${t('Toma {n}', { n: take.index })} · ${take.grams} g ${t('de hidratos')}`
  return take.salt ? `${carbs} + ${t('sal')}` : carbs
}

/** Reads "60", " 75 g" or "" (no strategy). Undefined when it isn't a sensible amount. */
export function parseCarbsPerHour(text: string): number | null | undefined {
  const match = /^(\d{0,3})\s*(?:g(?:\/h)?)?$/i.exec(text.trim())
  if (!match) return undefined
  if (match[1] === '') return null
  const n = Number(match[1])
  return n > 0 && n <= 200 ? n : undefined
}
