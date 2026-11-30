import { describe, expect, it } from 'vitest'
import type { RawPoint, TrackPoint } from '../types/track'
import {
  buildTrackPoints,
  findNearestIndexByDistance,
  findNearestIndexByLatLng,
  haversineMeters,
  interpolateAtDistance,
  totalElevationGain,
} from './geo'

/** ~111.2 m per 0.001° of latitude. */
const METERS_PER_MILLIDEGREE_LAT = 111.19

const tp = (distance: number, ele = 0, lat = distance / 1000, lon = 0): TrackPoint => ({
  lat,
  lon,
  ele,
  distance,
})

describe('haversineMeters', () => {
  it('is zero for identical points', () => {
    expect(haversineMeters(40, -3, 40, -3)).toBe(0)
  })

  it('matches the known length of one degree of latitude', () => {
    expect(haversineMeters(0, 0, 1, 0)).toBeCloseTo(111_195, -1)
  })

  it('is symmetric', () => {
    expect(haversineMeters(40.4, -3.7, 41.4, 2.2)).toBeCloseTo(haversineMeters(41.4, 2.2, 40.4, -3.7), 6)
  })
})

describe('buildTrackPoints', () => {
  it('returns an empty array for no points', () => {
    expect(buildTrackPoints([])).toEqual([])
  })

  it('accumulates distance along the track', () => {
    const raw: RawPoint[] = [
      { lat: 0, lon: 0, ele: 100 },
      { lat: 0.001, lon: 0, ele: 100 },
      { lat: 0.002, lon: 0, ele: 100 },
    ]
    const points = buildTrackPoints(raw)
    expect(points[0].distance).toBe(0)
    expect(points[1].distance).toBeCloseTo(METERS_PER_MILLIDEGREE_LAT, 0)
    expect(points[2].distance).toBeCloseTo(2 * METERS_PER_MILLIDEGREE_LAT, 0)
  })

  it('smooths elevation within the window and keeps the raw value', () => {
    const raw: RawPoint[] = [
      { lat: 0, lon: 0, ele: 100 },
      { lat: 0.0001, lon: 0, ele: 110 },
      { lat: 0.0002, lon: 0, ele: 100 },
    ]
    // Points ~11 m apart with a centered 30 m window (±15 m): the middle point averages
    // all three, each end only itself and its neighbour.
    const points = buildTrackPoints(raw, 30)
    expect(points[0].ele).toBeCloseTo(105, 6)
    expect(points[1].ele).toBeCloseTo(310 / 3, 6)
    expect(points[2].ele).toBeCloseTo(105, 6)
    expect(points[1].eleRaw).toBe(110)
  })

  it('does not smooth across points outside the window', () => {
    const raw: RawPoint[] = [
      { lat: 0, lon: 0, ele: 100 },
      { lat: 0.01, lon: 0, ele: 200 },
    ]
    const points = buildTrackPoints(raw, 30)
    expect(points.map((p) => p.ele)).toEqual([100, 200])
  })

  it('skips missing elevation and falls back to 0 when there is none', () => {
    const points = buildTrackPoints(
      [
        { lat: 0, lon: 0, ele: null },
        { lat: 0.0001, lon: 0, ele: 50 },
        { lat: 0.01, lon: 0, ele: null },
      ],
      30,
    )
    expect(points[0].ele).toBe(50)
    expect(points[0].eleRaw).toBeUndefined()
    expect(points[2].ele).toBe(0)
  })
})

describe('totalElevationGain', () => {
  it('sums only positive deltas', () => {
    expect(totalElevationGain([tp(0, 100), tp(1, 120), tp(2, 110), tp(3, 130)])).toBe(40)
  })

  it('is zero for fewer than two points', () => {
    expect(totalElevationGain([])).toBe(0)
    expect(totalElevationGain([tp(0, 100)])).toBe(0)
  })
})

describe('findNearestIndexByDistance', () => {
  const points = [tp(0), tp(100), tp(200), tp(300)]

  it('returns -1 for an empty track', () => {
    expect(findNearestIndexByDistance([], 10)).toBe(-1)
  })

  it('finds exact and nearest matches', () => {
    expect(findNearestIndexByDistance(points, 200)).toBe(2)
    expect(findNearestIndexByDistance(points, 140)).toBe(1)
    expect(findNearestIndexByDistance(points, 160)).toBe(2)
  })

  it('clamps outside the track', () => {
    expect(findNearestIndexByDistance(points, -50)).toBe(0)
    expect(findNearestIndexByDistance(points, 1000)).toBe(3)
  })
})

describe('interpolateAtDistance', () => {
  const points = [tp(0, 0, 0, 0), tp(100, 0, 1, 2), tp(200, 0, 2, 4)]

  it('returns null for an empty track', () => {
    expect(interpolateAtDistance([], 0)).toBeNull()
  })

  it('interpolates linearly between points', () => {
    expect(interpolateAtDistance(points, 50)).toEqual({ lat: 0.5, lon: 1 })
    expect(interpolateAtDistance(points, 175)).toEqual({ lat: 1.75, lon: 3.5 })
  })

  it('clamps to the ends of the track', () => {
    expect(interpolateAtDistance(points, -10)).toEqual({ lat: 0, lon: 0 })
    expect(interpolateAtDistance(points, 999)).toEqual({ lat: 2, lon: 4 })
  })

  it('handles a single point', () => {
    expect(interpolateAtDistance([tp(0, 0, 5, 6)], 10)).toEqual({ lat: 5, lon: 6 })
  })
})

describe('findNearestIndexByLatLng', () => {
  it('returns the closest point', () => {
    const points = [tp(0, 0, 0, 0), tp(1, 0, 1, 1), tp(2, 0, 2, 2)]
    expect(findNearestIndexByLatLng(points, 1.1, 0.9)).toBe(1)
    expect(findNearestIndexByLatLng(points, 5, 5)).toBe(2)
  })
})
