import type { FeedMarker, PaceZone, TrackPoint } from '../types/track'
import { interpolateAtDistance } from './geo'
import { formatPace } from './pace'
import { t } from '../i18n'

/** Garmin's TCX schema caps course names at 15 characters and course point names at 10. */
const COURSE_NAME_MAX = 15
const POINT_NAME_MAX = 10
/** Plenty for a watch to follow a route; keeps files small on long courses. */
const MAX_TRACKPOINTS = 3000

export interface TcxInput {
  name: string
  points: TrackPoint[]
  zones: PaceZone[]
  markers: FeedMarker[]
  /** Carbohydrate takes, sent as Food course points ("Toma 30g"). */
  intakes?: { distance: number; grams: number; salt: boolean }[]
  /** Planned elapsed seconds at a distance; must be defined for the whole course. */
  etaAt: (distance: number) => number | null
  /** Start of the race as a Date (timestamps only matter relative to it on the watch). */
  start: Date
}

interface CoursePoint {
  distance: number
  name: string
  type: 'Water' | 'Food' | 'Generic'
  notes?: string
}

/** A Garmin TCX course: the route with a planned time at every point (so the watch can race
 * against the plan) and course points for each feed and the start and end of each pace zone.
 * Returns null when the plan can't be timed (no target pace). */
export function buildTcxCourse({
  name,
  points,
  zones,
  markers,
  intakes = [],
  etaAt,
  start,
}: TcxInput): string | null {
  if (points.length < 2) return null
  const total = points.at(-1)!.distance
  const totalSeconds = etaAt(total)
  if (totalSeconds === null) return null

  const t0 = start.getTime()
  const timeAt = (distance: number): string | null => {
    const eta = etaAt(distance)
    return eta === null ? null : new Date(t0 + eta * 1000).toISOString()
  }

  const stride = Math.max(1, Math.ceil(points.length / MAX_TRACKPOINTS))
  const kept = points.filter((_, i) => i % stride === 0 || i === points.length - 1)
  const trackpoints: string[] = []
  for (const p of kept) {
    const time = timeAt(p.distance)
    if (time === null) return null
    trackpoints.push(
      `<Trackpoint><Time>${time}</Time>${position(p.lat, p.lon)}<AltitudeMeters>${p.ele.toFixed(1)}</AltitudeMeters><DistanceMeters>${p.distance.toFixed(1)}</DistanceMeters></Trackpoint>`,
    )
  }

  const coursePoints: CoursePoint[] = [
    ...markers.map((m): CoursePoint => {
      const kind = m.type === 'food' ? t('Comida') : t('Agua')
      return {
        distance: m.distanceMeters,
        name: m.label || kind,
        type: m.type === 'food' ? 'Food' : 'Water',
        notes: m.label ? kind : undefined,
      }
    }),
    ...intakes.map((take): CoursePoint => {
      const what = [
        take.grams > 0 && `${take.grams} g ${t('de hidratos')}`,
        take.salt && t('1 pastilla de sal'),
      ].filter(Boolean)
      const saltTag = take.salt ? '+S' : ''
      return {
        distance: take.distance,
        name: take.grams > 0 ? `${t('Toma')} ${take.grams}g${saltTag}` : t('Sal'),
        type: 'Food',
        notes: what.join(' + '),
      }
    }),
    ...zones.flatMap((z): CoursePoint[] => [
      {
        distance: z.startDistanceMeters,
        name: `${t('Ritmo')} ${formatPace(z.paceSecPerKm)}`,
        type: 'Generic',
        notes: z.label || undefined,
      },
      { distance: z.endDistanceMeters, name: t('Fin zona'), type: 'Generic' },
    ]),
  ]
    .filter((c) => c.distance >= 0 && c.distance <= total)
    .sort((a, b) => a.distance - b.distance)

  const coursePointXml: string[] = []
  for (const c of coursePoints) {
    const at = interpolateAtDistance(points, c.distance)
    const time = timeAt(c.distance)
    if (!at || time === null) continue
    const notes = c.notes ? `<Notes>${xml(c.notes)}</Notes>` : ''
    coursePointXml.push(
      `<CoursePoint><Name>${xml(truncate(c.name, POINT_NAME_MAX))}</Name><Time>${time}</Time>${position(at.lat, at.lon)}<PointType>${c.type}</PointType>${notes}</CoursePoint>`,
    )
  }

  const first = points[0]
  const last = points.at(-1)!
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<TrainingCenterDatabase xmlns="http://www.garmin.com/xmlschemas/TrainingCenterDatabase/v2" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xsi:schemaLocation="http://www.garmin.com/xmlschemas/TrainingCenterDatabase/v2 http://www.garmin.com/xmlschemas/TrainingCenterDatabasev2.xsd">',
    '<Courses><Course>',
    `<Name>${xml(truncate(name, COURSE_NAME_MAX))}</Name>`,
    `<Lap><TotalTimeSeconds>${totalSeconds.toFixed(0)}</TotalTimeSeconds><DistanceMeters>${total.toFixed(1)}</DistanceMeters><BeginPosition><LatitudeDegrees>${first.lat}</LatitudeDegrees><LongitudeDegrees>${first.lon}</LongitudeDegrees></BeginPosition><EndPosition><LatitudeDegrees>${last.lat}</LatitudeDegrees><LongitudeDegrees>${last.lon}</LongitudeDegrees></EndPosition><Intensity>Active</Intensity></Lap>`,
    `<Track>${trackpoints.join('')}</Track>`,
    ...coursePointXml,
    '</Course></Courses>',
    '</TrainingCenterDatabase>',
  ].join('\n')
}

/** Start time for the course: the race start when set (local wall time in this browser),
 * otherwise today at 09:00 — the watch only uses times relative to the first point. */
export function courseStart(raceStart: string | null, now = new Date()): Date {
  if (raceStart) return new Date(`${raceStart}:00`)
  const d = new Date(now)
  d.setHours(9, 0, 0, 0)
  return d
}

/** A safe file name from the route name ("Trail Sierra 30K" → "trail-sierra-30k.tcx"). */
export function courseFileName(name: string): string {
  const slug = name
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
  return `${slug || t('recorrido')}.tcx`
}

function position(lat: number, lon: number): string {
  return `<Position><LatitudeDegrees>${lat.toFixed(6)}</LatitudeDegrees><LongitudeDegrees>${lon.toFixed(6)}</LongitudeDegrees></Position>`
}

function truncate(text: string, max: number): string {
  const chars = [...text.trim()]
  return chars.length <= max ? chars.join('') : chars.slice(0, max).join('').trimEnd()
}

function xml(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;')
}
