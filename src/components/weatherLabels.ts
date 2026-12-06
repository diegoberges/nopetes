import { compassPoint, type RelativeWind } from '../lib/weather'
import { t } from '../i18n'

export const RELATIVE_WIND_LABEL: Record<RelativeWind, string> = {
  head: t('de cara'),
  tail: t('a favor'),
  'cross-left': t('lateral izq.'),
  'cross-right': t('lateral dcha.'),
}

/** "de cara / a favor / lateral" in words stay in ink: the colour lives in the wind discs and
 * arrows, so wind orange never reads as the red of a climb, a slower zone or "Eliminar". */
export const RELATIVE_WIND_COLOR: Record<RelativeWind, string> = {
  head: 'text-ink',
  tail: 'text-ink',
  'cross-left': 'text-gray-700',
  'cross-right': 'text-gray-700',
}

/** Below this speed the wind hardly costs time: it is drawn grey and called "calma", so only
 * wind that matters takes the wind colours. */
export const CALM_KMH = 10
export const CALM_HEX = '#a3a29a'

export function isCalm(speedKmh: number): boolean {
  return speedKmh < CALM_KMH
}

/** The colour for wind at this speed: grey when calm, else how it hits. */
export function windHex(relative: RelativeWind | null, speedKmh: number): string {
  return isCalm(speedKmh) ? CALM_HEX : RELATIVE_WIND_HEX[relative ?? 'unknown']
}

/** "calma" when calm, else "de cara / a favor / lateral …" (null when unknown). */
export function windWord(relative: RelativeWind | null, speedKmh: number): string | null {
  if (isCalm(speedKmh)) return t('calma')
  return relative ? RELATIVE_WIND_LABEL[relative] : null
}

/** "18° · 72 % · 9 km/h de cara": weather at a point of the plan, as one short line. */
export function planWeatherText(w: {
  temperature: number
  humidity: number
  windSpeed: number
  relative: RelativeWind | null
}): string {
  const word = windWord(w.relative, w.windSpeed)
  const speed = `${Math.round(w.windSpeed)} km/h`
  const wind = word ? `${speed} ${word}` : speed
  return `${Math.round(w.temperature)}° · ${Math.round(w.humidity)} % · ${wind}`
}

export function windText(speed: number, from: number): string {
  return `${Math.round(speed)} km/h ${compassPoint(from)}`
}

/** Hex colors for SVG/Leaflet drawings (head = orange, tail = green, cross = slate). */
export const RELATIVE_WIND_HEX: Record<RelativeWind | 'unknown', string> = {
  head: '#ea580c',
  tail: '#16a34a',
  'cross-left': '#64748b',
  'cross-right': '#64748b',
  unknown: '#64748b',
}
