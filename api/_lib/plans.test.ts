import { describe, expect, it } from 'vitest'
import {
  expandTrackPoints,
  isValidUuid,
  mapPlanSummary,
  normalizeTrackPoints,
  validateCreatePlanBody,
  validatePatchPlanBody,
  type PlanRow,
} from './plans.js'

describe('api/_lib/plans', () => {
  it('validates UUIDs strictly', () => {
    expect(isValidUuid('550e8400-e29b-41d4-a716-446655440000')).toBe(true)
    expect(isValidUuid('not-a-uuid')).toBe(false)
    expect(isValidUuid(undefined)).toBe(false)
  })

  it('compacts and expands TrackPoints while rounding precision', () => {
    const compacted = normalizeTrackPoints([
      { lat: 40.4167754, lon: -3.7037902, ele: 650.44, distance: 0 },
      [40.417, -3.704, 655.78, 125.66],
    ])
    expect(compacted).toEqual([
      [40.416775, -3.70379, 650.4, 0],
      [40.417, -3.704, 655.8, 125.7],
    ])
    expect(expandTrackPoints(compacted)).toEqual([
      { lat: 40.416775, lon: -3.70379, ele: 650.4, distance: 0 },
      { lat: 40.417, lon: -3.704, ele: 655.8, distance: 125.7 },
    ])
  })

  it('rejects tracks with fewer than 2 points or non-finite values', () => {
    expect(normalizeTrackPoints([[40, -3, 600, 0]])).toBeNull()
    expect(
      normalizeTrackPoints([
        [40, -3, Number.NaN, 0],
        [40.1, -3.1, 610, 100],
      ]),
    ).toBeNull()
  })

  it('validates a create plan payload', () => {
    const res = validateCreatePlanBody({
      name: '  Maratón Madrid  ',
      notes: 'Salir suave',
      trackSource: 'gpx',
      totalDistanceMeters: 42195,
      totalElevationGainMeters: 450,
      globalPaceSecPerKm: 300,
      raceDate: '2026-04-26',
      raceTime: '09:00',
      mapStyle: 'road',
      points: [
        { lat: 40.4, lon: -3.7, ele: 650, distance: 0 },
        { lat: 40.5, lon: -3.6, ele: 700, distance: 1000 },
      ],
    })
    expect(res.ok).toBe(true)
    if (res.ok) {
      expect(res.value.planInsert.name).toBe('Maratón Madrid')
      expect(res.value.planInsert.notes).toBe('Salir suave')
      expect(res.value.planInsert.race_date).toBe('2026-04-26')
      expect(res.value.planInsert.race_time).toBe('09:00')
      expect(res.value.points).toHaveLength(2)
    }
  })

  it('validates partial patch payloads including archived and expectedVersion', () => {
    const res = validatePatchPlanBody({
      name: 'Plan B',
      archived: true,
      expectedVersion: 3,
    })
    expect(res.ok).toBe(true)
    if (res.ok) {
      expect(res.value.expectedVersion).toBe(3)
      expect(res.value.updates.name).toBe('Plan B')
      expect(typeof res.value.updates.archived_at).toBe('string')
    }

    const empty = validatePatchPlanBody({ expectedVersion: 1 })
    expect(empty).toEqual({ ok: false, error: 'no_fields_to_update' })
  })

  it('normalizes Postgres time HH:MM:SS to HH:MM in summary DTO', () => {
    const row: PlanRow = {
      id: '550e8400-e29b-41d4-a716-446655440000',
      user_id: '550e8400-e29b-41d4-a716-446655440001',
      name: 'Trail',
      notes: '',
      track_source: 'strava',
      strava_route_id: '123456',
      total_distance_meters: 25000,
      total_elevation_gain_meters: 1200,
      global_pace_sec_per_km: 360,
      terrain_adjust: true,
      race_date: '2026-06-15',
      race_time: '08:30:00',
      map_style: 'trail',
      map_layers: {},
      nutrition: {},
      zones: [],
      markers: [],
      archived_at: null,
      is_public: false,
      share_token: '550e8400-e29b-41d4-a716-446655440002',
      last_opened_at: '2026-05-01T10:00:00Z',
      version: 2,
      schema_version: 1,
      created_at: '2026-05-01T10:00:00Z',
      updated_at: '2026-05-01T11:00:00Z',
    }
    expect(mapPlanSummary(row).raceTime).toBe('08:30')
  })
})
