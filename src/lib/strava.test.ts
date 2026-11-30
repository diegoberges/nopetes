import { describe, expect, it } from 'vitest'
import { paceFromEstimate, trackFromStreams } from './strava'

describe('trackFromStreams', () => {
  it('builds a track from lat/lng and altitude streams', () => {
    const track = trackFromStreams(
      {
        latlng: {
          data: [
            [0, 0],
            [0.001, 0],
            [0.002, 0],
          ],
        },
        altitude: { data: [100, 100, 100] },
      },
      { name: 'Ruta', sourceRouteId: '3344556677889900112' },
    )
    expect(track.name).toBe('Ruta')
    expect(track.source).toBe('strava')
    expect(track.sourceRouteId).toBe('3344556677889900112')
    expect(track.points).toHaveLength(3)
    expect(track.totalDistanceMeters).toBeCloseTo(222.4, 0)
    expect(track.totalElevationGainMeters).toBe(0)
  })

  it('tolerates a missing altitude stream', () => {
    const track = trackFromStreams({ latlng: { data: [[1, 1]] } }, { name: 'x' })
    expect(track.points[0].ele).toBe(0)
  })

  it('throws when there is no route geometry', () => {
    expect(() => trackFromStreams({}, { name: 'x' })).toThrow(/no tiene recorrido/)
  })
})

describe('paceFromEstimate', () => {
  it('derives sec/km from the estimated time', () => {
    expect(paceFromEstimate(6300, 21_000)).toBe(300)
  })

  it('is null without an estimate or distance', () => {
    expect(paceFromEstimate(null, 21_000)).toBeNull()
    expect(paceFromEstimate(0, 21_000)).toBeNull()
    expect(paceFromEstimate(6300, 0)).toBeNull()
  })
})
