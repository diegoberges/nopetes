import type { VercelRequest, VercelResponse } from '@vercel/node'
import { getValidSession } from './strava.js'
import { isSupabaseConfigured } from './supabase.js'
import { ensureSessionUserId } from './users.js'

export type CompactPoint = [number, number, number, number]

export interface ApiTrackPoint {
  lat: number
  lon: number
  ele: number
  distance: number
}

export interface ApiPaceZone {
  id: string
  startDistanceMeters: number
  endDistanceMeters: number
  paceSecPerKm: number
  label?: string
}

export interface ApiFeedMarker {
  id: string
  type: 'food' | 'drink'
  distanceMeters: number
  label?: string
}

export interface ApiNutritionPlan {
  carbsPerHour: number | null
  everyMin: 30 | 60
  saltEveryHour: boolean
}

export interface ApiMapLayers {
  relief: boolean
  fountains: boolean
  peaks: boolean
  intakes: boolean
  wind: boolean
  weather: boolean
}

export interface PlanRow {
  id: string
  user_id: string
  name: string
  notes: string
  track_source: 'gpx' | 'strava'
  strava_route_id: string | null
  total_distance_meters: number
  total_elevation_gain_meters: number
  global_pace_sec_per_km: number | null
  terrain_adjust: boolean
  race_date: string | null
  race_time: string | null
  map_style: 'road' | 'trail'
  map_layers: Partial<ApiMapLayers>
  nutrition: Partial<ApiNutritionPlan>
  zones: ApiPaceZone[]
  markers: ApiFeedMarker[]
  archived_at: string | null
  is_public: boolean
  share_token: string | null
  last_opened_at: string
  version: number
  schema_version: number
  created_at: string
  updated_at: string
}

export interface PlanSummaryDto {
  id: string
  name: string
  notes: string
  trackSource: 'gpx' | 'strava'
  stravaRouteId: string | null
  totalDistanceMeters: number
  totalElevationGainMeters: number
  globalPaceSecPerKm: number | null
  raceDate: string | null
  raceTime: string | null
  mapStyle: 'road' | 'trail'
  archivedAt: string | null
  isPublic: boolean
  shareToken: string | null
  lastOpenedAt: string
  version: number
  createdAt: string
  updatedAt: string
}

export interface PlanDetailDto extends PlanSummaryDto {
  terrainAdjust: boolean
  mapLayers: Partial<ApiMapLayers>
  nutrition: Partial<ApiNutritionPlan>
  zones: ApiPaceZone[]
  markers: ApiFeedMarker[]
  points: ApiTrackPoint[]
}

export const PLAN_SUMMARY_COLUMNS =
  'id, user_id, name, notes, track_source, strava_route_id, total_distance_meters, total_elevation_gain_meters, global_pace_sec_per_km, race_date, race_time, map_style, archived_at, is_public, share_token, last_opened_at, version, created_at, updated_at'

export const PLAN_DETAIL_COLUMNS =
  `${PLAN_SUMMARY_COLUMNS}, terrain_adjust, map_layers, nutrition, zones, markers, schema_version`

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/
const TIME_RE = /^\d{2}:\d{2}(:\d{2})?$/

export function isValidUuid(value: unknown): value is string {
  return typeof value === 'string' && UUID_RE.test(value)
}

/** Authenticates the request via the Strava iron-session cookie and resolves the Supabase user UUID.
 * Writes the appropriate 401/503 JSON error and returns null when unauthorized or unconfigured. */
export async function requireAuthenticatedUser(
  req: VercelRequest,
  res: VercelResponse,
): Promise<string | null> {
  if (!isSupabaseConfigured()) {
    res.status(503).json({ error: 'database_not_configured' })
    return null
  }

  const session = await getValidSession(req, res)
  if (!session) {
    res.status(401).json({ error: 'not_connected' })
    return null
  }

  try {
    return await ensureSessionUserId(res, session)
  } catch (err) {
    console.error('Failed to resolve user from session:', err)
    res.status(502).json({ error: 'user_sync_failed' })
    return null
  }
}

function round(value: number, decimals: number): number {
  const factor = 10 ** decimals
  return Math.round(value * factor) / factor
}

/** Accepts either compact `[lat, lon, ele, distance]` tuples or `{ lat, lon, ele, distance }` objects
 * and normalizes them into compact rounded tuples for storage in `plan_tracks`. */
export function normalizeTrackPoints(input: unknown): CompactPoint[] | null {
  if (!Array.isArray(input) || input.length < 2 || input.length > 100_000) return null

  const out: CompactPoint[] = new Array(input.length)
  for (let i = 0; i < input.length; i++) {
    const item = input[i]
    let lat: unknown
    let lon: unknown
    let ele: unknown
    let dist: unknown

    if (Array.isArray(item) && item.length >= 4) {
      ;[lat, lon, ele, dist] = item
    } else if (item && typeof item === 'object') {
      const obj = item as Record<string, unknown>
      lat = obj.lat
      lon = obj.lon
      ele = obj.ele
      dist = obj.distance
    } else {
      return null
    }

    if (
      typeof lat !== 'number' ||
      typeof lon !== 'number' ||
      typeof ele !== 'number' ||
      typeof dist !== 'number' ||
      !Number.isFinite(lat) ||
      !Number.isFinite(lon) ||
      !Number.isFinite(ele) ||
      !Number.isFinite(dist)
    ) {
      return null
    }

    out[i] = [round(lat, 6), round(lon, 6), round(ele, 1), round(dist, 1)]
  }
  return out
}

export function expandTrackPoints(tuples: unknown): ApiTrackPoint[] {
  if (!Array.isArray(tuples)) return []
  const out: ApiTrackPoint[] = []
  for (const item of tuples) {
    if (Array.isArray(item) && item.length >= 4) {
      out.push({
        lat: Number(item[0]),
        lon: Number(item[1]),
        ele: Number(item[2]),
        distance: Number(item[3]),
      })
    } else if (item && typeof item === 'object') {
      const obj = item as Record<string, unknown>
      out.push({
        lat: Number(obj.lat),
        lon: Number(obj.lon),
        ele: Number(obj.ele),
        distance: Number(obj.distance),
      })
    }
  }
  return out
}

function normalizeRaceTime(value: string | null): string | null {
  if (!value) return null
  // Postgres `time` returns "HH:MM:SS"; the UI works with "HH:MM".
  return value.length >= 5 ? value.slice(0, 5) : value
}

export function mapPlanSummary(row: PlanRow): PlanSummaryDto {
  return {
    id: row.id,
    name: row.name,
    notes: row.notes ?? '',
    trackSource: row.track_source,
    stravaRouteId: row.strava_route_id,
    totalDistanceMeters: row.total_distance_meters,
    totalElevationGainMeters: row.total_elevation_gain_meters,
    globalPaceSecPerKm: row.global_pace_sec_per_km,
    raceDate: row.race_date,
    raceTime: normalizeRaceTime(row.race_time),
    mapStyle: row.map_style,
    archivedAt: row.archived_at,
    isPublic: row.is_public,
    shareToken: row.share_token,
    lastOpenedAt: row.last_opened_at,
    version: row.version,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

export function mapPlanDetail(row: PlanRow, rawPoints: unknown): PlanDetailDto {
  return {
    ...mapPlanSummary(row),
    terrainAdjust: row.terrain_adjust,
    mapLayers: row.map_layers ?? {},
    nutrition: row.nutrition ?? {},
    zones: Array.isArray(row.zones) ? row.zones : [],
    markers: Array.isArray(row.markers) ? row.markers : [],
    points: expandTrackPoints(rawPoints),
  }
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value)
}

export interface ValidatedCreatePlan {
  planInsert: {
    name: string
    notes: string
    track_source: 'gpx' | 'strava'
    strava_route_id: string | null
    total_distance_meters: number
    total_elevation_gain_meters: number
    global_pace_sec_per_km: number | null
    terrain_adjust: boolean
    race_date: string | null
    race_time: string | null
    map_style: 'road' | 'trail'
    map_layers: Record<string, unknown>
    nutrition: Record<string, unknown>
    zones: unknown[]
    markers: unknown[]
    is_public: boolean
  }
  points: CompactPoint[]
}

export function validateCreatePlanBody(
  body: unknown,
): { ok: true; value: ValidatedCreatePlan } | { ok: false; error: string } {
  if (!isPlainObject(body)) return { ok: false, error: 'invalid_body' }

  const name = typeof body.name === 'string' ? body.name.trim() : ''
  if (!name || name.length > 200) return { ok: false, error: 'invalid_name' }

  const notes = typeof body.notes === 'string' ? body.notes.slice(0, 10_000) : ''

  const trackSource = body.trackSource
  if (trackSource !== 'gpx' && trackSource !== 'strava') {
    return { ok: false, error: 'invalid_track_source' }
  }

  const stravaRouteId =
    body.stravaRouteId === undefined || body.stravaRouteId === null
      ? null
      : typeof body.stravaRouteId === 'string'
        ? body.stravaRouteId.slice(0, 40)
        : null

  const totalDistanceMeters = body.totalDistanceMeters
  const totalElevationGainMeters = body.totalElevationGainMeters
  if (
    typeof totalDistanceMeters !== 'number' ||
    !Number.isFinite(totalDistanceMeters) ||
    totalDistanceMeters < 0 ||
    typeof totalElevationGainMeters !== 'number' ||
    !Number.isFinite(totalElevationGainMeters) ||
    totalElevationGainMeters < 0
  ) {
    return { ok: false, error: 'invalid_track_metrics' }
  }

  const points = normalizeTrackPoints(body.points)
  if (!points) return { ok: false, error: 'invalid_points' }

  const globalPaceSecPerKm =
    body.globalPaceSecPerKm === undefined || body.globalPaceSecPerKm === null
      ? null
      : typeof body.globalPaceSecPerKm === 'number' &&
          Number.isFinite(body.globalPaceSecPerKm) &&
          body.globalPaceSecPerKm > 0
        ? Math.round(body.globalPaceSecPerKm)
        : undefined
  if (globalPaceSecPerKm === undefined) return { ok: false, error: 'invalid_global_pace' }

  const terrainAdjust = typeof body.terrainAdjust === 'boolean' ? body.terrainAdjust : true

  const raceDate =
    body.raceDate === undefined || body.raceDate === null || body.raceDate === ''
      ? null
      : typeof body.raceDate === 'string' && DATE_RE.test(body.raceDate)
        ? body.raceDate
        : undefined
  if (raceDate === undefined) return { ok: false, error: 'invalid_race_date' }

  const raceTime =
    body.raceTime === undefined || body.raceTime === null || body.raceTime === ''
      ? null
      : typeof body.raceTime === 'string' && TIME_RE.test(body.raceTime)
        ? body.raceTime
        : undefined
  if (raceTime === undefined) return { ok: false, error: 'invalid_race_time' }

  const mapStyle = body.mapStyle === 'trail' ? 'trail' : 'road'
  const mapLayers = isPlainObject(body.mapLayers) ? body.mapLayers : {}
  const nutrition = isPlainObject(body.nutrition) ? body.nutrition : {}
  const zones = Array.isArray(body.zones) ? body.zones : []
  const markers = Array.isArray(body.markers) ? body.markers : []
  const isPublic = typeof body.isPublic === 'boolean' ? body.isPublic : false

  return {
    ok: true,
    value: {
      planInsert: {
        name,
        notes,
        track_source: trackSource,
        strava_route_id: stravaRouteId,
        total_distance_meters: totalDistanceMeters,
        total_elevation_gain_meters: totalElevationGainMeters,
        global_pace_sec_per_km: globalPaceSecPerKm,
        terrain_adjust: terrainAdjust,
        race_date: raceDate,
        race_time: raceTime,
        map_style: mapStyle,
        map_layers: mapLayers,
        nutrition,
        zones,
        markers,
        is_public: isPublic,
      },
      points,
    },
  }
}

export interface ValidatedPatchPlan {
  updates: Record<string, unknown>
  expectedVersion?: number
}

export function validatePatchPlanBody(
  body: unknown,
): { ok: true; value: ValidatedPatchPlan } | { ok: false; error: string } {
  if (!isPlainObject(body)) return { ok: false, error: 'invalid_body' }

  const updates: Record<string, unknown> = {}

  if ('name' in body) {
    const name = typeof body.name === 'string' ? body.name.trim() : ''
    if (!name || name.length > 200) return { ok: false, error: 'invalid_name' }
    updates.name = name
  }

  if ('notes' in body) {
    if (typeof body.notes !== 'string') return { ok: false, error: 'invalid_notes' }
    updates.notes = body.notes.slice(0, 10_000)
  }

  if ('globalPaceSecPerKm' in body) {
    if (body.globalPaceSecPerKm === null) {
      updates.global_pace_sec_per_km = null
    } else if (
      typeof body.globalPaceSecPerKm === 'number' &&
      Number.isFinite(body.globalPaceSecPerKm) &&
      body.globalPaceSecPerKm > 0
    ) {
      updates.global_pace_sec_per_km = Math.round(body.globalPaceSecPerKm)
    } else {
      return { ok: false, error: 'invalid_global_pace' }
    }
  }

  if ('terrainAdjust' in body) {
    if (typeof body.terrainAdjust !== 'boolean') return { ok: false, error: 'invalid_terrain_adjust' }
    updates.terrain_adjust = body.terrainAdjust
  }

  if ('raceDate' in body) {
    if (body.raceDate === null || body.raceDate === '') {
      updates.race_date = null
    } else if (typeof body.raceDate === 'string' && DATE_RE.test(body.raceDate)) {
      updates.race_date = body.raceDate
    } else {
      return { ok: false, error: 'invalid_race_date' }
    }
  }

  if ('raceTime' in body) {
    if (body.raceTime === null || body.raceTime === '') {
      updates.race_time = null
    } else if (typeof body.raceTime === 'string' && TIME_RE.test(body.raceTime)) {
      updates.race_time = body.raceTime
    } else {
      return { ok: false, error: 'invalid_race_time' }
    }
  }

  if ('mapStyle' in body) {
    if (body.mapStyle !== 'road' && body.mapStyle !== 'trail') {
      return { ok: false, error: 'invalid_map_style' }
    }
    updates.map_style = body.mapStyle
  }

  if ('mapLayers' in body) {
    if (!isPlainObject(body.mapLayers)) return { ok: false, error: 'invalid_map_layers' }
    updates.map_layers = body.mapLayers
  }

  if ('nutrition' in body) {
    if (!isPlainObject(body.nutrition)) return { ok: false, error: 'invalid_nutrition' }
    updates.nutrition = body.nutrition
  }

  if ('zones' in body) {
    if (!Array.isArray(body.zones)) return { ok: false, error: 'invalid_zones' }
    updates.zones = body.zones
  }

  if ('markers' in body) {
    if (!Array.isArray(body.markers)) return { ok: false, error: 'invalid_markers' }
    updates.markers = body.markers
  }

  if ('archived' in body) {
    if (typeof body.archived !== 'boolean') return { ok: false, error: 'invalid_archived' }
    updates.archived_at = body.archived ? new Date().toISOString() : null
  }

  if ('isPublic' in body) {
    if (typeof body.isPublic !== 'boolean') return { ok: false, error: 'invalid_is_public' }
    updates.is_public = body.isPublic
  }

  let expectedVersion: number | undefined
  if ('expectedVersion' in body && body.expectedVersion !== undefined) {
    if (
      typeof body.expectedVersion !== 'number' ||
      !Number.isInteger(body.expectedVersion) ||
      body.expectedVersion < 1
    ) {
      return { ok: false, error: 'invalid_expected_version' }
    }
    expectedVersion = body.expectedVersion
  }

  if (Object.keys(updates).length === 0) {
    return { ok: false, error: 'no_fields_to_update' }
  }

  return { ok: true, value: { updates, expectedVersion } }
}
