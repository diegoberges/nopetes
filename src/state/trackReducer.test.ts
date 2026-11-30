import { describe, expect, it } from 'vitest'
import type { AppState, FeedMarker, PaceZone, Track } from '../types/track'
import { initialAppState, trackReducer } from './trackReducer'

const track: Track = {
  id: 't1',
  name: 'Test',
  source: 'gpx',
  points: [],
  totalDistanceMeters: 10_000,
  totalElevationGainMeters: 0,
  createdAt: '2026-01-01T00:00:00.000Z',
}

const zone = (id: string, start: number, end: number): PaceZone => ({
  id,
  startDistanceMeters: start,
  endDistanceMeters: end,
  paceSecPerKm: 300,
})

const marker = (id: string, distanceMeters: number): FeedMarker => ({ id, type: 'drink', distanceMeters })

const withTrack: AppState = trackReducer(initialAppState, { type: 'LOAD_TRACK', track })

describe('trackReducer', () => {
  it('LOAD_TRACK resets plan data and closes the import panel', () => {
    const dirty: AppState = {
      ...withTrack,
      zones: [zone('z', 0, 1000)],
      markers: [marker('m', 500)],
      hoverDistanceMeters: 10,
      ui: { importPanelOpen: true, placingMarkerType: 'food' },
    }
    const next = trackReducer(dirty, { type: 'LOAD_TRACK', track })
    expect(next.track).toBe(track)
    expect(next.zones).toEqual([])
    expect(next.markers).toEqual([])
    expect(next.hoverDistanceMeters).toBeNull()
    expect(next.ui).toEqual({ importPanelOpen: false, placingMarkerType: null })
  })

  it('CLEAR_TRACK removes the track and reopens the import panel', () => {
    const next = trackReducer(withTrack, { type: 'CLEAR_TRACK' })
    expect(next.track).toBeNull()
    expect(next.ui.importPanelOpen).toBe(true)
  })

  it('updates settings', () => {
    let s = trackReducer(withTrack, { type: 'SET_MAP_STYLE', mapStyleId: 'trail' })
    s = trackReducer(s, { type: 'SET_GLOBAL_PACE', paceSecPerKm: 330 })
    expect(s.settings).toEqual({ mapStyle: 'trail', globalPaceSecPerKm: 330 })
  })

  it('ADD_ZONE keeps zones sorted by start', () => {
    let s = trackReducer(withTrack, { type: 'ADD_ZONE', zone: zone('b', 2000, 3000) })
    s = trackReducer(s, { type: 'ADD_ZONE', zone: zone('a', 0, 1000) })
    expect(s.zones.map((z) => z.id)).toEqual(['a', 'b'])
  })

  it('UPDATE_ZONE and REMOVE_ZONE', () => {
    let s = trackReducer(withTrack, { type: 'ADD_ZONE', zone: zone('a', 0, 1000) })
    s = trackReducer(s, { type: 'UPDATE_ZONE', id: 'a', patch: { paceSecPerKm: 250 } })
    expect(s.zones[0].paceSecPerKm).toBe(250)
    s = trackReducer(s, { type: 'REMOVE_ZONE', id: 'a' })
    expect(s.zones).toEqual([])
  })

  it('ADD_MARKER sorts markers and stops placing mode', () => {
    let s = trackReducer(withTrack, { type: 'SET_PLACING_MARKER_TYPE', markerType: 'drink' })
    s = trackReducer(s, { type: 'ADD_MARKER', marker: marker('b', 5000) })
    s = trackReducer(s, { type: 'ADD_MARKER', marker: marker('a', 1000) })
    expect(s.markers.map((m) => m.id)).toEqual(['a', 'b'])
    expect(s.ui.placingMarkerType).toBeNull()
  })

  it('UPDATE_MARKER and REMOVE_MARKER', () => {
    let s = trackReducer(withTrack, { type: 'ADD_MARKER', marker: marker('a', 1000) })
    s = trackReducer(s, { type: 'UPDATE_MARKER', id: 'a', patch: { label: 'Gel' } })
    expect(s.markers[0].label).toBe('Gel')
    s = trackReducer(s, { type: 'REMOVE_MARKER', id: 'a' })
    expect(s.markers).toEqual([])
  })

  it('transient UI actions', () => {
    let s = trackReducer(withTrack, { type: 'SET_HOVER_DISTANCE', distanceMeters: 42 })
    s = trackReducer(s, { type: 'SET_IMPORT_PANEL_OPEN', open: true })
    expect(s.hoverDistanceMeters).toBe(42)
    expect(s.ui.importPanelOpen).toBe(true)
  })

  describe('APPEND_ZONE', () => {
    it('does nothing without a track', () => {
      const action = { type: 'APPEND_ZONE', id: 'z', lengthMeters: 1000, fallbackPaceSecPerKm: 300 } as const
      expect(trackReducer(initialAppState, action)).toBe(initialAppState)
    })

    it('appends after the last zone using the global pace', () => {
      let s = trackReducer(withTrack, { type: 'SET_GLOBAL_PACE', paceSecPerKm: 320 })
      s = trackReducer(s, { type: 'ADD_ZONE', zone: zone('a', 0, 2000) })
      s = trackReducer(s, { type: 'APPEND_ZONE', id: 'b', lengthMeters: 1000, fallbackPaceSecPerKm: 300 })
      expect(s.zones[1]).toEqual({
        id: 'b',
        startDistanceMeters: 2000,
        endDistanceMeters: 3000,
        paceSecPerKm: 320,
      })
    })

    it('uses the fallback pace and clamps to the track length', () => {
      let s = trackReducer(withTrack, { type: 'ADD_ZONE', zone: zone('a', 0, 9500) })
      s = trackReducer(s, { type: 'APPEND_ZONE', id: 'b', lengthMeters: 1000, fallbackPaceSecPerKm: 300 })
      expect(s.zones[1]).toMatchObject({
        startDistanceMeters: 9500,
        endDistanceMeters: 10_000,
        paceSecPerKm: 300,
      })
    })

    it('does nothing when zones already cover the track', () => {
      const s = trackReducer(withTrack, { type: 'ADD_ZONE', zone: zone('a', 0, 10_000) })
      const action = { type: 'APPEND_ZONE', id: 'b', lengthMeters: 1000, fallbackPaceSecPerKm: 300 } as const
      expect(trackReducer(s, action)).toBe(s)
    })
  })

  it('ignores unknown actions', () => {
    // @ts-expect-error unknown action type
    expect(trackReducer(withTrack, { type: 'NOPE' })).toBe(withTrack)
  })
})
