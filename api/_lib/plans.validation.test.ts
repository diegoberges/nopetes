import type { VercelRequest, VercelResponse } from '@vercel/node'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  isSupabaseConfigured: vi.fn(),
  getValidSession: vi.fn(),
  ensureSessionUserId: vi.fn(),
}))
vi.mock('./supabase.js', () => ({ isSupabaseConfigured: mocks.isSupabaseConfigured }))
vi.mock('./strava.js', () => ({ getValidSession: mocks.getValidSession }))
vi.mock('./users.js', () => ({ ensureSessionUserId: mocks.ensureSessionUserId }))

import {
  expandTrackPoints,
  mapPlanDetail,
  normalizeTrackPoints,
  requireAuthenticatedUser,
  validateCreatePlanBody,
  validatePatchPlanBody,
  type PlanRow,
} from './plans.js'

function mockRes() {
  const res = { status: vi.fn(), json: vi.fn() }
  res.status.mockReturnValue(res)
  return res as unknown as VercelResponse & {
    status: ReturnType<typeof vi.fn>
    json: ReturnType<typeof vi.fn>
  }
}

const req = {} as VercelRequest

const points = [
  [40, -3, 600, 0],
  [40.1, -3.1, 610, 100],
]

const validCreate = {
  name: '  Maratón  ',
  notes: 'n',
  trackSource: 'strava',
  stravaRouteId: '1234567890',
  totalDistanceMeters: 42195,
  totalElevationGainMeters: 120,
  points,
  globalPaceSecPerKm: 299.6,
  terrainAdjust: false,
  raceDate: '2027-04-25',
  raceTime: '08:30',
  mapStyle: 'trail',
  mapLayers: { water: true },
  nutrition: { carbsPerHour: 60 },
  zones: [{ id: 'z' }],
  markers: [{ id: 'm' }],
  isPublic: true,
}

const row: PlanRow = {
  id: 'p',
  user_id: 'u',
  name: 'Plan',
  notes: null,
  track_source: 'gpx',
  strava_route_id: null,
  total_distance_meters: 1000,
  total_elevation_gain_meters: 10,
  global_pace_sec_per_km: null,
  race_date: null,
  race_time: '09:15:00',
  map_style: 'road',
  archived_at: null,
  is_public: false,
  share_token: null,
  last_opened_at: 'l',
  version: 1,
  created_at: 'c',
  updated_at: 'u',
  terrain_adjust: true,
  map_layers: null,
  nutrition: null,
  zones: null,
  markers: null,
  schema_version: 1,
} as unknown as PlanRow

describe('requireAuthenticatedUser', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })

  it('answers 503 when the database is not configured', async () => {
    mocks.isSupabaseConfigured.mockReturnValue(false)
    const res = mockRes()
    expect(await requireAuthenticatedUser(req, res)).toBeNull()
    expect(res.status).toHaveBeenCalledWith(503)
    expect(res.json).toHaveBeenCalledWith({ error: 'database_not_configured' })
  })

  it('answers 401 without a Strava session', async () => {
    mocks.isSupabaseConfigured.mockReturnValue(true)
    mocks.getValidSession.mockResolvedValue(null)
    const res = mockRes()
    expect(await requireAuthenticatedUser(req, res)).toBeNull()
    expect(res.status).toHaveBeenCalledWith(401)
  })

  it('returns the user id for a valid session', async () => {
    mocks.isSupabaseConfigured.mockReturnValue(true)
    mocks.getValidSession.mockResolvedValue({ accessToken: 't' })
    mocks.ensureSessionUserId.mockResolvedValue('user-1')
    const res = mockRes()
    expect(await requireAuthenticatedUser(req, res)).toBe('user-1')
    expect(res.status).not.toHaveBeenCalled()
  })

  it('answers 502 when the user cannot be resolved', async () => {
    mocks.isSupabaseConfigured.mockReturnValue(true)
    mocks.getValidSession.mockResolvedValue({ accessToken: 't' })
    mocks.ensureSessionUserId.mockRejectedValue(new Error('boom'))
    const res = mockRes()
    expect(await requireAuthenticatedUser(req, res)).toBeNull()
    expect(res.status).toHaveBeenCalledWith(502)
    expect(res.json).toHaveBeenCalledWith({ error: 'user_sync_failed' })
  })
})

describe('track points', () => {
  it('rejects non-arrays and malformed items', () => {
    expect(normalizeTrackPoints('x')).toBeNull()
    expect(normalizeTrackPoints([points[0], 'bad'])).toBeNull()
    expect(normalizeTrackPoints([points[0], [1, 2, 3, '4']])).toBeNull()
  })

  it('expands objects, skips garbage and tolerates non-arrays', () => {
    expect(expandTrackPoints(null)).toEqual([])
    expect(expandTrackPoints([{ lat: 1, lon: 2, ele: 3, distance: 4 }, 'x', 5, null])).toEqual([
      { lat: 1, lon: 2, ele: 3, distance: 4 },
    ])
  })
})

describe('mapPlanDetail', () => {
  it('fills defaults for missing JSON columns and trims the race time', () => {
    const detail = mapPlanDetail(row, [[1, 2, 3, 4]])
    expect(detail).toMatchObject({
      notes: '',
      raceTime: '09:15',
      mapLayers: {},
      nutrition: {},
      zones: [],
      markers: [],
      points: [{ lat: 1, lon: 2, ele: 3, distance: 4 }],
    })
  })
})

describe('validateCreatePlanBody', () => {
  it('normalises a complete body', () => {
    const result = validateCreatePlanBody(validCreate)
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.value.planInsert).toMatchObject({
      name: 'Maratón',
      track_source: 'strava',
      strava_route_id: '1234567890',
      global_pace_sec_per_km: 300,
      terrain_adjust: false,
      race_date: '2027-04-25',
      race_time: '08:30',
      map_style: 'trail',
      is_public: true,
    })
  })

  it('applies defaults for optional fields', () => {
    const result = validateCreatePlanBody({
      name: 'x',
      trackSource: 'gpx',
      totalDistanceMeters: 1,
      totalElevationGainMeters: 0,
      points,
      raceDate: '',
      raceTime: null,
    })
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.value.planInsert).toMatchObject({
      notes: '',
      strava_route_id: null,
      global_pace_sec_per_km: null,
      terrain_adjust: true,
      race_date: null,
      race_time: null,
      map_style: 'road',
      map_layers: {},
      nutrition: {},
      zones: [],
      markers: [],
      is_public: false,
    })
  })

  it.each([
    [null, 'invalid_body'],
    [[], 'invalid_body'],
    [{ ...validCreate, name: '   ' }, 'invalid_name'],
    [{ ...validCreate, name: 'x'.repeat(201) }, 'invalid_name'],
    [{ ...validCreate, trackSource: 'fit' }, 'invalid_track_source'],
    [{ ...validCreate, totalDistanceMeters: -1 }, 'invalid_track_metrics'],
    [{ ...validCreate, totalElevationGainMeters: Infinity }, 'invalid_track_metrics'],
    [{ ...validCreate, points: [] }, 'invalid_points'],
    [{ ...validCreate, globalPaceSecPerKm: 0 }, 'invalid_global_pace'],
    [{ ...validCreate, raceDate: '25/04/2027' }, 'invalid_race_date'],
    [{ ...validCreate, raceTime: '8h' }, 'invalid_race_time'],
  ])('rejects %j with %s', (body, error) => {
    expect(validateCreatePlanBody(body)).toEqual({ ok: false, error })
  })
})

describe('validatePatchPlanBody', () => {
  it('maps every editable field to its column', () => {
    const result = validatePatchPlanBody({
      name: ' Nuevo ',
      notes: 'notas',
      globalPaceSecPerKm: 330.4,
      terrainAdjust: false,
      raceDate: '2027-01-01',
      raceTime: '07:00:00',
      mapStyle: 'trail',
      mapLayers: { pois: true },
      nutrition: {},
      zones: [],
      markers: [],
      archived: false,
      isPublic: true,
      expectedVersion: 3,
    })
    expect(result).toEqual({
      ok: true,
      value: {
        expectedVersion: 3,
        updates: {
          name: 'Nuevo',
          notes: 'notas',
          global_pace_sec_per_km: 330,
          terrain_adjust: false,
          race_date: '2027-01-01',
          race_time: '07:00:00',
          map_style: 'trail',
          map_layers: { pois: true },
          nutrition: {},
          zones: [],
          markers: [],
          archived_at: null,
          is_public: true,
        },
      },
    })
  })

  it('clears nullable fields and stamps archiving', () => {
    const result = validatePatchPlanBody({
      globalPaceSecPerKm: null,
      raceDate: '',
      raceTime: null,
      archived: true,
    })
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.value.updates).toMatchObject({
      global_pace_sec_per_km: null,
      race_date: null,
      race_time: null,
    })
    expect(typeof result.value.updates.archived_at).toBe('string')
    expect(result.value.expectedVersion).toBeUndefined()
  })

  it.each([
    ['x', 'invalid_body'],
    [{}, 'no_fields_to_update'],
    [{ expectedVersion: undefined }, 'no_fields_to_update'],
    [{ name: '' }, 'invalid_name'],
    [{ notes: 1 }, 'invalid_notes'],
    [{ globalPaceSecPerKm: -5 }, 'invalid_global_pace'],
    [{ terrainAdjust: 'yes' }, 'invalid_terrain_adjust'],
    [{ raceDate: '2027-1-1' }, 'invalid_race_date'],
    [{ raceTime: 'noon' }, 'invalid_race_time'],
    [{ mapStyle: 'satellite' }, 'invalid_map_style'],
    [{ mapLayers: [] }, 'invalid_map_layers'],
    [{ nutrition: null }, 'invalid_nutrition'],
    [{ zones: {} }, 'invalid_zones'],
    [{ markers: 'm' }, 'invalid_markers'],
    [{ archived: 1 }, 'invalid_archived'],
    [{ isPublic: 'no' }, 'invalid_is_public'],
    [{ name: 'x', expectedVersion: 0 }, 'invalid_expected_version'],
    [{ name: 'x', expectedVersion: 1.5 }, 'invalid_expected_version'],
  ])('rejects %j with %s', (body, error) => {
    expect(validatePatchPlanBody(body)).toEqual({ ok: false, error })
  })
})
