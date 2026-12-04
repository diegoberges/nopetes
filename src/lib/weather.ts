import { readCached, writeCached } from './weatherCache'
import type { TrackPoint } from '../types/track'
import { haversineMeters, interpolateAtDistance } from './geo'
import { t } from '../i18n'

/** Where the numbers come from:
 * - forecast: Open-Meteo forecast (race within the next ~16 days, or the last few days)
 * - historical: average of the same calendar day over the previous HISTORICAL_YEARS years
 * - archive: the actual recorded weather (race further in the past) */
export type WeatherSource = 'forecast' | 'historical' | 'archive'

export interface HourlySeries {
  /** Local time at the location, "YYYY-MM-DDTHH:MM". */
  time: string[]
  temperature: number[]
  humidity: number[]
  /** km/h */
  windSpeed: number[]
  /** Meteorological direction the wind blows FROM, degrees (0 = north). */
  windFrom: number[]
}

export interface WeatherSample {
  distance: number
  series: HourlySeries
}

export interface WeatherData {
  source: WeatherSource
  /** Years averaged, for the 'historical' source. */
  years?: number[]
  samples: WeatherSample[]
}

export interface WeatherAt {
  temperature: number
  humidity: number
  windSpeed: number
  windFrom: number
}

export const FORECAST_HORIZON_DAYS = 15
const ARCHIVE_DELAY_DAYS = 5
export const HISTORICAL_YEARS = 3
const MAX_SAMPLES = 150
/** Days of hourly data requested from the race date on (covers ultras up to ~3 days). */
const WINDOW_DAYS = 3

// ---------------------------------------------------------------------------------------
// Local date/time helpers. Race start and Open-Meteo hourly times are both *local* wall
// times at the race location, so they're handled as naive timestamps (UTC arithmetic on the
// wall-clock fields) and never touch the browser's own timezone.

/** "YYYY-MM-DDTHH:MM" (or "YYYY-MM-DD") -> minutes on a naive local timeline. */
export function localToMinutes(local: string): number {
  const [date, time = '00:00'] = local.split('T')
  const [y, m, d] = date.split('-').map(Number)
  const [hh, mm] = time.split(':').map(Number)
  return Date.UTC(y, m - 1, d, hh, mm) / 60000
}

export function addDays(date: string, days: number): string {
  const [y, m, d] = date.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10)
}

export function daysBetween(from: string, to: string): number {
  return Math.round((localToMinutes(to) - localToMinutes(from)) / 1440)
}

/** Same month/day in another year (Feb 29 -> Feb 28 in non-leap years). */
export function sameDayInYear(date: string, year: number): string {
  const [, m, d] = date.split('-').map(Number)
  const lastDay = new Date(Date.UTC(year, m, 0)).getUTCDate()
  return `${year}-${String(m).padStart(2, '0')}-${String(Math.min(d, lastDay)).padStart(2, '0')}`
}

export function chooseWeatherSource(raceDate: string, today: string): WeatherSource {
  const days = daysBetween(today, raceDate)
  if (days > FORECAST_HORIZON_DAYS) return 'historical'
  if (days < -ARCHIVE_DELAY_DAYS) return 'archive'
  return 'forecast'
}

// ---------------------------------------------------------------------------------------
// Geometry

/** Distances (m) at which weather is sampled: every km (wider for very long routes) plus
 * the finish. */
export function sampleDistances(totalMeters: number): number[] {
  const step = Math.max(1000, Math.ceil(totalMeters / MAX_SAMPLES / 1000) * 1000)
  const out: number[] = []
  for (let d = 0; d < totalMeters; d += step) out.push(d)
  out.push(totalMeters)
  return out
}

/** Direction of travel (degrees, 0 = north, clockwise) around a distance on the track. */
export function bearingAt(points: TrackPoint[], distance: number, spanMeters = 100): number | null {
  const a = interpolateAtDistance(points, distance - spanMeters / 2)
  const b = interpolateAtDistance(points, distance + spanMeters / 2)
  if (!a || !b || haversineMeters(a.lat, a.lon, b.lat, b.lon) < 1) return null
  const toRad = (deg: number) => (deg * Math.PI) / 180
  const dLon = toRad(b.lon - a.lon)
  const y = Math.sin(dLon) * Math.cos(toRad(b.lat))
  const x =
    Math.cos(toRad(a.lat)) * Math.sin(toRad(b.lat)) -
    Math.sin(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.cos(dLon)
  return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360
}

export type RelativeWind = 'head' | 'tail' | 'cross-left' | 'cross-right'

/** How the wind hits a runner heading `bearing`: from ahead (head), behind (tail) or a side. */
export function relativeWind(windFrom: number, bearing: number): RelativeWind {
  const angle = ((windFrom - bearing + 540) % 360) - 180 // -180..180, 0 = straight ahead
  if (Math.abs(angle) <= 45) return 'head'
  if (Math.abs(angle) >= 135) return 'tail'
  return angle > 0 ? 'cross-right' : 'cross-left'
}

const COMPASS = ['N', 'NE', 'E', 'SE', 'S', t('SO'), t('O'), t('NO')]
export function compassPoint(deg: number): string {
  return COMPASS[Math.round((((deg % 360) + 360) % 360) / 45) % 8]
}

// ---------------------------------------------------------------------------------------
// Lookup

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t
}

/** Weather in a series at a local time, linearly interpolated between hours (wind direction
 * interpolated along the shortest arc). Null outside the series. */
export function weatherAtTime(series: HourlySeries, localMinutes: number): WeatherAt | null {
  const n = series.time.length
  if (n === 0) return null
  const first = localToMinutes(series.time[0])
  const step = n > 1 ? localToMinutes(series.time[1]) - first : 60
  const pos = (localMinutes - first) / step
  if (pos < 0 || pos > n - 1) return null
  const i = Math.min(Math.floor(pos), Math.max(n - 2, 0))
  const frac = n > 1 ? pos - i : 0
  const j = Math.min(i + 1, n - 1)
  const dirDelta = ((series.windFrom[j] - series.windFrom[i] + 540) % 360) - 180
  return {
    temperature: lerp(series.temperature[i], series.temperature[j], frac),
    humidity: lerp(series.humidity[i], series.humidity[j], frac),
    windSpeed: lerp(series.windSpeed[i], series.windSpeed[j], frac),
    windFrom: (series.windFrom[i] + dirDelta * frac + 360) % 360,
  }
}

/** Weather at a distance along the route when the runner gets there (`raceStart` local
 * time + `elapsedSeconds`), using the nearest sampled location. */
export function weatherAtDistance(
  data: WeatherData,
  distance: number,
  raceStart: string,
  elapsedSeconds: number,
): WeatherAt | null {
  if (data.samples.length === 0) return null
  let nearest = data.samples[0]
  for (const s of data.samples) {
    if (Math.abs(s.distance - distance) < Math.abs(nearest.distance - distance)) nearest = s
  }
  return weatherAtTime(nearest.series, localToMinutes(raceStart) + elapsedSeconds / 60)
}

// ---------------------------------------------------------------------------------------
// Open-Meteo

const HOURLY_VARS = 'temperature_2m,relative_humidity_2m,wind_speed_10m,wind_direction_10m'

interface OpenMeteoLocation {
  hourly: {
    time: string[]
    temperature_2m: (number | null)[]
    relative_humidity_2m: (number | null)[]
    wind_speed_10m: (number | null)[]
    wind_direction_10m: (number | null)[]
  }
}

export function buildOpenMeteoUrl(
  source: 'forecast' | 'archive',
  locations: { lat: number; lon: number }[],
  startDate: string,
  endDate: string,
): string {
  const base =
    source === 'forecast'
      ? 'https://api.open-meteo.com/v1/forecast'
      : 'https://archive-api.open-meteo.com/v1/archive'
  const params = new URLSearchParams({
    latitude: locations.map((l) => l.lat.toFixed(4)).join(','),
    longitude: locations.map((l) => l.lon.toFixed(4)).join(','),
    hourly: HOURLY_VARS,
    start_date: startDate,
    end_date: endDate,
    timezone: 'auto',
    wind_speed_unit: 'kmh',
  })
  return `${base}?${params}`
}

/** Normalizes an Open-Meteo response (object for one location, array for several), filling
 * null gaps with the previous value. */
export function parseOpenMeteo(json: OpenMeteoLocation | OpenMeteoLocation[]): HourlySeries[] {
  const list = Array.isArray(json) ? json : [json]
  const fill = (values: (number | null)[]) => {
    let last = values.find((v) => v !== null) ?? 0
    return values.map((v) => {
      if (v !== null) last = v
      return last
    })
  }
  return list.map(({ hourly }) => ({
    time: hourly.time,
    temperature: fill(hourly.temperature_2m),
    humidity: fill(hourly.relative_humidity_2m),
    windSpeed: fill(hourly.wind_speed_10m),
    windFrom: fill(hourly.wind_direction_10m),
  }))
}

/** Averages same-length-ish series from several years onto the race year's calendar:
 * scalar mean for temperature/humidity/speed, vector mean for wind direction. */
export function averageSeries(series: HourlySeries[], raceYear: number): HourlySeries {
  const n = Math.min(...series.map((s) => s.time.length))
  const out: HourlySeries = { time: [], temperature: [], humidity: [], windSpeed: [], windFrom: [] }
  for (let i = 0; i < n; i++) {
    const mean = (pick: (s: HourlySeries) => number) =>
      series.reduce((sum, s) => sum + pick(s), 0) / series.length
    // Vector mean: east/north components of the wind (meteorological "from" direction).
    let east = 0
    let north = 0
    for (const s of series) {
      const rad = (s.windFrom[i] * Math.PI) / 180
      east += Math.sin(rad) * s.windSpeed[i]
      north += Math.cos(rad) * s.windSpeed[i]
    }
    out.time.push(String(raceYear) + series[0].time[i].slice(4))
    out.temperature.push(mean((s) => s.temperature[i]))
    out.humidity.push(mean((s) => s.humidity[i]))
    out.windSpeed.push(mean((s) => s.windSpeed[i]))
    out.windFrom.push(((Math.atan2(east, north) * 180) / Math.PI + 360) % 360)
  }
  return out
}

/** One Open-Meteo request, answered from the browser's cache when it's fresh enough. */
async function getSeries(url: string, signal?: AbortSignal): Promise<HourlySeries[]> {
  const storage = browserStorage()
  const cached = readCached(storage, url)
  if (cached !== undefined) return parseOpenMeteo(cached as OpenMeteoLocation | OpenMeteoLocation[])
  const res = await fetch(url, { signal })
  if (res.status === 429) {
    throw new Error(
      t('Open-Meteo ha limitado las consultas de hoy desde esta conexión. Vuelve a intentarlo mañana.'),
    )
  }
  if (!res.ok) throw new Error(t('No se pudo obtener el tiempo (Open-Meteo).'))
  const json = (await res.json()) as OpenMeteoLocation | OpenMeteoLocation[]
  writeCached(storage, url, json)
  return parseOpenMeteo(json)
}

function browserStorage(): Storage | undefined {
  try {
    return typeof localStorage === 'undefined' ? undefined : localStorage
  } catch {
    return undefined
  }
}

/** The HISTORICAL_YEARS most recent years before the race whose same-day window is already
 * in the archive (it lags a few days behind today). */
export function historicalYears(raceDate: string, today: string): number[] {
  let year = Number(raceDate.slice(0, 4)) - 1
  const lastArchived = addDays(today, -ARCHIVE_DELAY_DAYS)
  while (addDays(sameDayInYear(raceDate, year), WINDOW_DAYS - 1) > lastArchived) year--
  return Array.from({ length: HISTORICAL_YEARS }, (_, k) => year - k)
}

/** Fetches hourly weather for every sample location of a route around the race date. */
export async function fetchRouteWeather(
  points: TrackPoint[],
  totalMeters: number,
  raceStart: string,
  today: string,
  signal?: AbortSignal,
): Promise<WeatherData> {
  const distances = sampleDistances(totalMeters)
  const locations = distances.map((d) => interpolateAtDistance(points, d)!).filter(Boolean)
  const raceDate = raceStart.slice(0, 10)
  const source = chooseWeatherSource(raceDate, today)
  const toSamples = (series: HourlySeries[]) => series.map((s, i) => ({ distance: distances[i], series: s }))

  if (source === 'forecast') {
    const lastForecastDay = addDays(today, FORECAST_HORIZON_DAYS)
    const windowEnd = addDays(raceDate, WINDOW_DAYS - 1)
    // ISO dates compare correctly as strings.
    const end = windowEnd < lastForecastDay ? windowEnd : lastForecastDay
    return {
      source,
      samples: toSamples(await getSeries(buildOpenMeteoUrl('forecast', locations, raceDate, end), signal)),
    }
  }

  if (source === 'archive') {
    const url = buildOpenMeteoUrl('archive', locations, raceDate, addDays(raceDate, WINDOW_DAYS - 1))
    return { source, samples: toSamples(await getSeries(url, signal)) }
  }

  const raceYear = Number(raceDate.slice(0, 4))
  const years = historicalYears(raceDate, today)
  const perYear = await Promise.all(
    years.map((year) => {
      const start = sameDayInYear(raceDate, year)
      return getSeries(
        buildOpenMeteoUrl('archive', locations, start, addDays(start, WINDOW_DAYS - 1)),
        signal,
      )
    }),
  )
  const averaged = locations.map((_, i) =>
    averageSeries(
      perYear.map((series) => series[i]),
      raceYear,
    ),
  )
  return { source, years, samples: toSamples(averaged) }
}
