import { t } from '../i18n'

/** Formats a pace in seconds/km as "m:ss" (e.g. 330 -> "5:30"). */
export function formatPace(secPerKm: number): string {
  const totalSeconds = Math.round(secPerKm)
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  return `${minutes}:${seconds.toString().padStart(2, '0')}`
}

/** Parses a "m:ss" or "mm:ss" pace string into seconds/km. Returns null if unparseable. */
export function parsePace(text: string): number | null {
  // "5:30", "5.30", "5,30", "5'30" and "5'30''" are all 5:30; "5" is 5:00; "6,3" is 6:30 (a
  // single digit after the separator is tens of seconds, as runners say it).
  const match = /^(\d{1,2})(?:[:.,'’´]([0-5]\d|[0-5])(?:''|"|’’)?)?$/.exec(text.trim())
  if (!match) return null
  const minutes = Number.parseInt(match[1], 10)
  const secondsText = match[2] ?? '0'
  const seconds = secondsText.length === 1 ? Number(secondsText) * 10 : Number(secondsText)
  return minutes * 60 + seconds
}

export type PaceComparison = 'faster' | 'slower' | 'even' | 'unknown'

/** Classifies a zone's pace relative to the global pace, with a small deadband around "even"
 * so near-identical paces don't flicker between faster/slower. */
export function comparePace(
  zonePaceSecPerKm: number,
  globalPaceSecPerKm: number | null,
  deadbandSeconds = 3,
): PaceComparison {
  if (globalPaceSecPerKm === null) return 'unknown'
  const delta = zonePaceSecPerKm - globalPaceSecPerKm
  if (Math.abs(delta) <= deadbandSeconds) return 'even'
  // A lower pace (sec/km) means running faster.
  return delta < 0 ? 'faster' : 'slower'
}

/** Tailwind-friendly color tokens for each pace comparison, used for zone bands/badges. */
export const PACE_COMPARISON_COLORS: Record<PaceComparison, { fill: string; border: string; text: string }> =
  {
    faster: { fill: 'rgba(34,197,94,0.14)', border: '#22c55e', text: '#15803d' },
    slower: { fill: 'rgba(249,115,22,0.14)', border: '#f97316', text: '#a85400' },
    even: { fill: 'rgba(111,110,104,0.14)', border: '#6f6e68', text: '#454541' },
    unknown: { fill: 'rgba(163,162,154,0.12)', border: '#a3a29a', text: '#5a5a55' },
  }

/** A Spanish decimal: fixed digits with a comma (e.g. 21.83, 1 -> "21,8"). */
export function formatDecimal(value: number, digits: number): string {
  return value.toFixed(digits).replace('.', ',')
}

/** A pace with its unit, so it never reads as a time of day (e.g. 690 -> "11:30/km"). */
export function formatPaceUnit(secPerKm: number): string {
  return `${formatPace(secPerKm)}/km`
}

/** Km to read, with one decimal, as on the plan sheet and the profile (e.g. 8340 -> "8,3"). */
export function formatKmShort(meters: number): string {
  return formatDecimal(meters / 1000, 1)
}

/** Formats meters as a human-friendly distance label (e.g. 21834 -> "21,8 km"). */
export function formatDistance(meters: number): string {
  return `${formatKmShort(meters)} km`
}

/** Formats meters as elevation in whole meters (e.g. 123.4 -> "123 m"). */
export function formatElevation(meters: number): string {
  return `${Math.round(meters)} m`
}

/** Estimated time to run a given distance at a given pace, formatted as "H:MM:SS" or "M:SS". */
export function formatDuration(distanceMeters: number, paceSecPerKm: number): string {
  const totalSeconds = Math.round((distanceMeters / 1000) * paceSecPerKm)
  const hours = Math.floor(totalSeconds / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  const seconds = totalSeconds % 60
  if (hours > 0) {
    return `${hours}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`
  }
  return `${minutes}:${seconds.toString().padStart(2, '0')}`
}

/** Parses a km value typed with either "," or "." as decimal separator. */
export function parseKm(text: string): number | undefined {
  const n = Number.parseFloat(text.trim().replace(',', '.'))
  return Number.isFinite(n) && n >= 0 ? n : undefined
}

/** Km to edit, with two decimals (e.g. 3 -> "3,00"); parseKm reads it back. */
export function formatKm(km: number): string {
  return formatDecimal(km, 2)
}

/** Paces a person can run or walk a race at (sec/km). Also reads an ambiguous "a:bb" total. */
const PLAUSIBLE_RACE_PACE = { min: 120, max: 30 * 60 }

export function isPlausiblePace(secPerKm: number): boolean {
  return secPerKm >= PLAUSIBLE_RACE_PACE.min && secPerKm <= PLAUSIBLE_RACE_PACE.max
}

/** Pace parser adapted to CommitInput's contract (undefined = invalid, or not a pace anyone
 * races at, such as "0:05"). */
export function parsePaceInput(text: string): number | undefined {
  const pace = parsePace(text)
  return pace !== null && isPlausiblePace(pace) ? pace : undefined
}

/** Why parsePaceInput turned `text` down. */
export function paceInputMessage(text: string): string {
  return parsePace(text) === null
    ? t('Escribe min:seg por km, como 5:30 o 5,30')
    : t('Escribe un ritmo entre {min} y {max} por km', {
        min: formatPace(PLAUSIBLE_RACE_PACE.min),
        max: formatPace(PLAUSIBLE_RACE_PACE.max),
      })
}

/** Parses a typed time of day ("8:30", "08:30", "8.30", "8h30", "0830", "8") into "HH:MM".
 * Returns undefined when it isn't a valid time. */
export function parseTimeOfDay(text: string): string | undefined {
  const typed = text.trim().toLowerCase()
  const match = /^(\d{1,2})(?:[:.h]?(\d{2}))?h?$/.exec(typed)
  if (!match) return undefined
  const hours = Number(match[1])
  const minutes = match[2] === undefined ? 0 : Number(match[2])
  if (hours > 23 || minutes > 59) return undefined
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`
}

/** Parses a race duration: "1:45:30", "3h30", "3h", "45:30". Two parts are read as h:mm when
 * that gives a plausible pace over `distanceMeters` ("1:45" for a half), otherwise as mm:ss
 * ("45:30" for a 10K). Returns seconds, or undefined when it isn't a duration. */
export function parseDuration(text: string, distanceMeters: number): number | undefined {
  const typed = text.trim().toLowerCase().replaceAll(/\s+/g, '')
  const hms = /^(\d{1,3}):([0-5]\d):([0-5]\d)$/.exec(typed)
  if (hms) return Number(hms[1]) * 3600 + Number(hms[2]) * 60 + Number(hms[3])
  const hm = /^(\d{1,3})h(?:([0-5]?\d)m?)?$/.exec(typed)
  if (hm) return Number(hm[1]) * 3600 + Number(hm[2] ?? 0) * 60
  const km = distanceMeters / 1000
  const plausible = (seconds: number) => km > 0 && isPlausiblePace(seconds / km)
  // A bare number: minutes ("45", "99") unless only hours make sense ("3" for a marathon).
  const bare = /^(\d{1,3})$/.exec(typed)
  if (bare) {
    const n = Number(bare[1])
    return plausible(n * 60) || !plausible(n * 3600) ? n * 60 : n * 3600
  }
  const two = /^(\d{1,3})[:.,]([0-5]\d)$/.exec(typed)
  if (!two) return undefined
  const a = Number(two[1])
  const b = Number(two[2])
  const asHours = a * 3600 + b * 60
  return plausible(asHours) ? asHours : a * 60 + b
}
