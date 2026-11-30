import { compassPoint, type RelativeWind } from '../lib/weather'

export const RELATIVE_WIND_LABEL: Record<RelativeWind, string> = {
  head: 'de cara',
  tail: 'a favor',
  'cross-left': 'lateral izq.',
  'cross-right': 'lateral dcha.',
}

export const RELATIVE_WIND_COLOR: Record<RelativeWind, string> = {
  head: 'text-orange-600 dark:text-orange-400',
  tail: 'text-green-600 dark:text-green-400',
  'cross-left': 'text-gray-600 dark:text-gray-300',
  'cross-right': 'text-gray-600 dark:text-gray-300',
}

export function windText(speed: number, from: number): string {
  return `${Math.round(speed)} km/h ${compassPoint(from)}`
}
