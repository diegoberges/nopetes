/** The app speaks Spanish (its source language) and English. */
export type Locale = 'es' | 'en'

export const LOCALES: readonly Locale[] = ['es', 'en']

/** The language picked by hand, remembered per browser; it wins over the detected one. */
export const LOCALE_KEY = 'run-planification:locale'

/** Time zones of the places where Spanish is spoken (Spain, Hispanic America, Puerto Rico and
 * Equatorial Guinea), legacy aliases included. The time zone is where the device is, so it
 * stands for the location without asking for it or calling a server. */
const SPANISH_SPEAKING_TIME_ZONES = new Set([
  // Spain
  'Europe/Madrid',
  'Africa/Ceuta',
  'Atlantic/Canary',
  // Mexico
  'America/Mexico_City',
  'America/Cancun',
  'America/Merida',
  'America/Monterrey',
  'America/Matamoros',
  'America/Chihuahua',
  'America/Ciudad_Juarez',
  'America/Ojinaga',
  'America/Mazatlan',
  'America/Bahia_Banderas',
  'America/Hermosillo',
  'America/Tijuana',
  'America/Ensenada',
  'America/Santa_Isabel',
  'Mexico/General',
  'Mexico/BajaNorte',
  'Mexico/BajaSur',
  // Central America and the Caribbean
  'America/Guatemala',
  'America/El_Salvador',
  'America/Tegucigalpa',
  'America/Managua',
  'America/Costa_Rica',
  'America/Panama',
  'America/Havana',
  'Cuba',
  'America/Santo_Domingo',
  'America/Puerto_Rico',
  // South America
  'America/Bogota',
  'America/Caracas',
  'America/Guayaquil',
  'Pacific/Galapagos',
  'America/Lima',
  'America/La_Paz',
  'America/Santiago',
  'America/Punta_Arenas',
  'Pacific/Easter',
  'Chile/Continental',
  'Chile/EasterIsland',
  'America/Asuncion',
  'America/Montevideo',
  'America/Buenos_Aires',
  'America/Catamarca',
  'America/Cordoba',
  'America/Jujuy',
  'America/Mendoza',
  'America/Rosario',
  // Africa
  'Africa/Malabo',
])

function isSpanishSpeakingTimeZone(timeZone: string): boolean {
  return SPANISH_SPEAKING_TIME_ZONES.has(timeZone) || timeZone.startsWith('America/Argentina/')
}

/** A zone that says nothing about the place (servers, privacy modes). */
function isPlacelessTimeZone(timeZone: string | undefined): boolean {
  return !timeZone || timeZone === 'UTC' || timeZone === 'GMT' || timeZone.startsWith('Etc/')
}

export function isLocale(value: unknown): value is Locale {
  return value === 'es' || value === 'en'
}

/** The language to show: the one picked by hand if any; otherwise Spanish where Spanish is
 * spoken (by the device's time zone) and English everywhere else. Only when the time zone
 * tells no place does the browser's language decide. */
export function pickLocale({
  stored,
  timeZone,
  languages,
}: {
  stored?: string | null
  timeZone?: string
  languages?: readonly string[]
}): Locale {
  if (isLocale(stored)) return stored
  if (isPlacelessTimeZone(timeZone)) {
    return languages?.[0]?.toLowerCase().startsWith('es') ? 'es' : 'en'
  }
  return isSpanishSpeakingTimeZone(timeZone!) ? 'es' : 'en'
}

function readStored(): string | null {
  try {
    return localStorage.getItem(LOCALE_KEY)
  } catch {
    return null
  }
}

function readTimeZone(): string | undefined {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone
  } catch {
    return undefined
  }
}

/** The language for this browser (see pickLocale). Outside a browser (tests), Spanish. */
export function detectLocale(): Locale {
  if (typeof window === 'undefined') return 'es'
  return pickLocale({ stored: readStored(), timeZone: readTimeZone(), languages: navigator.languages })
}
