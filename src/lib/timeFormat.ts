import { localToMinutes } from './weather'

const STEPS_MINUTES = [5, 10, 15, 20, 30, 60, 90, 120, 180, 240, 360]
const MIN_TICK_SPACING_PX = 64

/** Elapsed time as "H:MM". */
export function formatHoursMinutes(seconds: number): string {
  const minutes = Math.round(seconds / 60)
  return `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, '0')}`
}

/** Local clock time "HH:MM" at `seconds` after a "YYYY-MM-DDTHH:MM" start. */
export function clockAt(raceStart: string, seconds: number): string {
  const minutes = Math.round(localToMinutes(raceStart) + seconds / 60)
  const dayMinutes = ((minutes % 1440) + 1440) % 1440
  return `${String(Math.floor(dayMinutes / 60)).padStart(2, '0')}:${String(dayMinutes % 60).padStart(2, '0')}`
}

/** Smallest "round" interval that keeps ticks at least MIN_TICK_SPACING_PX apart. */
export function tickStepMinutes(totalSeconds: number, plotWidthPx: number): number {
  const pxPerMinute = plotWidthPx / Math.max(totalSeconds / 60, 1)
  return STEPS_MINUTES.find((m) => m * pxPerMinute >= MIN_TICK_SPACING_PX) ?? STEPS_MINUTES.at(-1)!
}
