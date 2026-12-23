import type { AppSettings, FeedMarker, FeedMarkerType, PaceZone, Track } from '../types/track'
import { trackFromGpxText } from './gpxFile'
import { t } from '../i18n'

/** The route behind "Ver un ejemplo": the PR-M 1 Circular de la Pedriza, a real course. Track
 * from OpenStreetMap (relation 6705769, ODbL), elevation from the Copernicus terrain model via
 * Open-Meteo, smoothed; the GPX carries the attribution. Served from public/examples. */
export const EXAMPLE_GPX_URL = '/examples/pedriza.gpx'

export const EXAMPLE_ROUTE = {
  name: t('Circular de la Pedriza'),
  distanceKm: 21.8,
  gainMeters: 1349,
  /** Elevation (m) at 73 even steps along the course, for the welcome's small profile. */
  profile: [
    910, 919, 933, 948, 977, 1015, 1106, 1138, 1172, 1206, 1245, 1285, 1350, 1394, 1463, 1544, 1578, 1612,
    1601, 1509, 1457, 1507, 1631, 1643, 1665, 1715, 1779, 1793, 1800, 1804, 1866, 1872, 1913, 1977, 1970,
    1908, 1880, 1867, 1801, 1751, 1736, 1743, 1620, 1596, 1577, 1552, 1450, 1346, 1283, 1251, 1197, 1171,
    1147, 1137, 1132, 1090, 1059, 1039, 1033, 1022, 1016, 1006, 1016, 981, 974, 960, 945, 935, 928, 929, 927,
    922, 912,
  ],
} as const

/** The example's pace zone and feeds (km), drawn on the welcome's profile and placed in the plan. */
export const EXAMPLE_ZONE = { fromKm: 5.6, toKm: 10.1, paceSecPerKm: 11 * 60 + 30, label: t('Subida larga') }
export const EXAMPLE_FEEDS: readonly { km: number; type: FeedMarkerType }[] = [
  { km: 6, type: 'drink' },
  { km: 10.3, type: 'food' },
  { km: 15.6, type: 'drink' },
]

/** What the example plan gives, as the app computes it (8:30/km adjusted by grade, a Sunday 08:30
 * start), for the welcome card. examplePlan.test.ts keeps the finish time in step. */
export const EXAMPLE_RESULT = { paceSecPerKm: 8 * 60 + 30, start: '08:30', finish: '3:19:03' }

/** The coming Sunday (a week on if today is Sunday), as "YYYY-MM-DD", so the forecast is live. */
export function nextSunday(from: Date = new Date()): string {
  const d = new Date(from.getFullYear(), from.getMonth(), from.getDate())
  d.setDate(d.getDate() + (7 - d.getDay()))
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

/** The name the example plan opens with. */
export function exampleName(routeName: string): string {
  return t('Ejemplo · {name}', { name: routeName })
}

/** A filled-in plan on the example route: a trail pace adjusted by grade, a Sunday 08:30 start,
 * a slower zone for the long climb and three feed stations, so the first look shows the whole
 * plan (passage times, weather, takes) before the runner loads their own route. */
export function examplePlan(
  gpxText: string,
  settings: AppSettings,
  now: Date = new Date(),
): { track: Track; planName: string; zones: PaceZone[]; markers: FeedMarker[]; settings: AppSettings } {
  const track = trackFromGpxText(gpxText, EXAMPLE_ROUTE.name)
  const km = (n: number) => Math.min(n * 1000, track.totalDistanceMeters)
  return {
    track,
    planName: exampleName(track.name),
    zones: [
      {
        id: crypto.randomUUID(),
        startDistanceMeters: km(EXAMPLE_ZONE.fromKm),
        endDistanceMeters: km(EXAMPLE_ZONE.toKm),
        paceSecPerKm: EXAMPLE_ZONE.paceSecPerKm,
        label: EXAMPLE_ZONE.label,
      },
    ],
    markers: EXAMPLE_FEEDS.map((feed) => ({
      id: crypto.randomUUID(),
      type: feed.type,
      distanceMeters: km(feed.km),
    })),
    settings: {
      ...settings,
      globalPaceSecPerKm: EXAMPLE_RESULT.paceSecPerKm,
      terrainAdjust: true,
      raceDate: nextSunday(now),
      raceTime: EXAMPLE_RESULT.start,
      mapStyle: 'trail',
    },
  }
}
