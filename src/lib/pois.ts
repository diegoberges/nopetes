import type { TrackPoint } from '../types/track'
import { haversineMeters } from './geo'

/** Points of interest along the route, from OpenStreetMap: where to drink, and the summits and
 * passes you cross. */
export type PoiKind = 'water' | 'peak' | 'pass' | 'shelter'

export interface Poi {
  id: string
  kind: PoiKind
  name?: string
  lat: number
  lon: number
  /** Altitude from OSM, meters, when tagged. */
  ele?: number
  /** Distance along the route of the nearest track point, meters. */
  distance: number
  /** How far off the route it is, meters. */
  offset: number
}

/** How far from the route each kind still counts as "on the way". */
export const POI_MAX_OFFSET: Record<PoiKind, number> = { water: 150, peak: 250, pass: 150, shelter: 300 }

/** Water sources this close to a planned drink are already covered by it. */
const WATER_NEAR_FEED_METERS = 100

export interface OverpassElement {
  type: string
  id: number
  lat?: number
  lon?: number
  tags?: Record<string, string>
}

/** Overpass QL for drinking water, springs, taps, peaks, passes and saddles inside a box. */
export function overpassQuery(points: TrackPoint[], marginDeg = 0.004): string {
  let south = Infinity
  let west = Infinity
  let north = -Infinity
  let east = -Infinity
  for (const p of points) {
    south = Math.min(south, p.lat)
    north = Math.max(north, p.lat)
    west = Math.min(west, p.lon)
    east = Math.max(east, p.lon)
  }
  const bbox = [south - marginDeg, west - marginDeg, north + marginDeg, east + marginDeg]
    .map((v) => v.toFixed(5))
    .join(',')
  const filters = [
    '["amenity"="drinking_water"]',
    '["natural"="spring"]',
    '["man_made"="water_tap"]',
    '["amenity"="fountain"]["drinking_water"="yes"]',
    '["natural"="peak"]',
    '["natural"="saddle"]',
    '["mountain_pass"="yes"]',
    '["tourism"="alpine_hut"]',
    '["tourism"="wilderness_hut"]',
    '["amenity"="shelter"]',
  ]
  return `[out:json][timeout:25];(${filters.map((f) => `node${f}(${bbox});`).join('')});out body;`
}

function kindOf(tags: Record<string, string>): PoiKind | null {
  if (
    tags.amenity === 'drinking_water' ||
    tags.natural === 'spring' ||
    tags.man_made === 'water_tap' ||
    (tags.amenity === 'fountain' && tags.drinking_water === 'yes')
  ) {
    // A spring or tap explicitly marked as not drinkable isn't a place to drink.
    return tags.drinking_water === 'no' ? null : 'water'
  }
  if (tags.natural === 'peak') return 'peak'
  if (tags.natural === 'saddle' || tags.mountain_pass === 'yes') return 'pass'
  if (tags.tourism === 'alpine_hut' || tags.tourism === 'wilderness_hut' || tags.amenity === 'shelter') {
    return 'shelter'
  }
  return null
}

/** The OSM elements close enough to the route, placed along it and sorted by distance.
 * Water within 100 m of a planned drink is left out (that feed already covers it). */
export function poisAlongRoute(
  elements: OverpassElement[],
  points: TrackPoint[],
  drinkDistances: number[] = [],
): Poi[] {
  const out: Poi[] = []
  for (const el of elements) {
    if (el.type !== 'node' || el.lat === undefined || el.lon === undefined) continue
    const tags = el.tags ?? {}
    const kind = kindOf(tags)
    if (!kind) continue
    const { index, meters } = nearestPoint(points, el.lat, el.lon)
    if (meters > POI_MAX_OFFSET[kind]) continue
    const distance = points[index].distance
    if (kind === 'water' && drinkDistances.some((d) => Math.abs(d - distance) < WATER_NEAR_FEED_METERS)) {
      continue
    }
    const ele = tags.ele ? Number.parseFloat(tags.ele) : Number.NaN
    out.push({
      id: `${el.type}/${el.id}`,
      kind,
      name: tags.name || undefined,
      lat: el.lat,
      lon: el.lon,
      ele: Number.isFinite(ele) ? ele : undefined,
      distance,
      offset: Math.round(meters),
    })
  }
  return out.sort((a, b) => a.distance - b.distance)
}

function nearestPoint(points: TrackPoint[], lat: number, lon: number): { index: number; meters: number } {
  // Squared degrees (longitude scaled by latitude) find the candidate; haversine measures it.
  const k = Math.cos((lat * Math.PI) / 180) ** 2
  let index = 0
  let best = Infinity
  for (let i = 0; i < points.length; i++) {
    const dLat = points[i].lat - lat
    const dLon = points[i].lon - lon
    const d = dLat * dLat + k * dLon * dLon
    if (d < best) {
      best = d
      index = i
    }
  }
  return { index, meters: haversineMeters(lat, lon, points[index].lat, points[index].lon) }
}

/** "Fuente del Pino", "Fuente", "Manantial"... the label for a POI. */
export function poiLabel(poi: Poi): string {
  if (poi.name) return poi.name
  return { water: 'Fuente', peak: 'Cumbre', pass: 'Collado', shelter: 'Refugio' }[poi.kind]
}
