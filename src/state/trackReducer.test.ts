import { describe, expect, it } from 'vitest'
import type { AppState, FeedMarker, PaceZone, Track } from '../types/track'
import { initialAppState, raceStartOf, trackReducer } from './trackReducer'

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
      ui: { importPanelOpen: true, tool: 'food', selection: { kind: 'zone', id: 'z' } },
    }
    const next = trackReducer(dirty, { type: 'LOAD_TRACK', track })
    expect(next.track).toBe(track)
    expect(next.zones).toEqual([])
    expect(next.markers).toEqual([])
    expect(next.hoverDistanceMeters).toBeNull()
    expect(next.ui).toEqual({ importPanelOpen: false, tool: null, selection: null })
  })

  it('CLEAR_TRACK removes the track without opening the import panel', () => {
    const next = trackReducer(withTrack, { type: 'CLEAR_TRACK' })
    expect(next.track).toBeNull()
    expect(next.ui.importPanelOpen).toBe(false)
  })

  it('updates settings', () => {
    let s = trackReducer(withTrack, { type: 'SET_MAP_STYLE', mapStyleId: 'trail' })
    s = trackReducer(s, { type: 'SET_GLOBAL_PACE', paceSecPerKm: 330 })
    expect(raceStartOf(s.settings)).toBeNull()
    s = trackReducer(s, { type: 'SET_RACE_DATE', raceDate: '2026-12-06' })
    expect(raceStartOf(s.settings)).toBeNull()
    s = trackReducer(s, { type: 'SET_RACE_TIME', raceTime: '08:30' })
    s = trackReducer(s, { type: 'SET_TERRAIN_ADJUST', enabled: false })
    expect(s.settings).toEqual({
      mapStyle: 'trail',
      globalPaceSecPerKm: 330,
      terrainAdjust: false,
      raceDate: '2026-12-06',
      raceTime: '08:30',
    })
    expect(raceStartOf(s.settings)).toBe('2026-12-06T08:30')
  })

  it('ADD_ZONE keeps zones sorted by start', () => {
    let s = trackReducer(withTrack, { type: 'ADD_ZONE', zone: zone('b', 2000, 3000) })
    s = trackReducer(s, { type: 'ADD_ZONE', zone: zone('a', 0, 1000) })
    expect(s.zones.map((z) => z.id)).toEqual(['a', 'b'])
  })

  it('ADD_ZONE selects the new zone and drops the active tool', () => {
    let s = trackReducer(withTrack, { type: 'SET_TOOL', tool: 'zone' })
    s = trackReducer(s, { type: 'ADD_ZONE', zone: zone('a', 0, 1000) })
    expect(s.ui.selection).toEqual({ kind: 'zone', id: 'a' })
    expect(s.ui.tool).toBeNull()
  })

  it('UPDATE_ZONE and REMOVE_ZONE', () => {
    let s = trackReducer(withTrack, { type: 'ADD_ZONE', zone: zone('a', 0, 1000) })
    s = trackReducer(s, { type: 'UPDATE_ZONE', id: 'a', patch: { paceSecPerKm: 250 } })
    expect(s.zones[0].paceSecPerKm).toBe(250)
    s = trackReducer(s, { type: 'REMOVE_ZONE', id: 'a' })
    expect(s.zones).toEqual([])
  })

  it('ADD_MARKER sorts markers, selects the new one and drops the tool', () => {
    let s = trackReducer(withTrack, { type: 'SET_TOOL', tool: 'drink' })
    s = trackReducer(s, { type: 'ADD_MARKER', marker: marker('b', 5000) })
    s = trackReducer(s, { type: 'ADD_MARKER', marker: marker('a', 1000) })
    expect(s.markers.map((m) => m.id)).toEqual(['a', 'b'])
    expect(s.ui.tool).toBeNull()
    expect(s.ui.selection).toEqual({ kind: 'marker', id: 'a' })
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

  describe('selection', () => {
    it('removing the selected item clears the selection', () => {
      let s = trackReducer(withTrack, { type: 'ADD_ZONE', zone: zone('a', 0, 1000) })
      s = trackReducer(s, { type: 'REMOVE_ZONE', id: 'a' })
      expect(s.ui.selection).toBeNull()
      s = trackReducer(s, { type: 'ADD_MARKER', marker: marker('m', 100) })
      s = trackReducer(s, { type: 'REMOVE_MARKER', id: 'm' })
      expect(s.ui.selection).toBeNull()
    })

    it('removing another item keeps the selection', () => {
      let s = trackReducer(withTrack, { type: 'ADD_ZONE', zone: zone('a', 0, 1000) })
      s = trackReducer(s, { type: 'ADD_ZONE', zone: zone('b', 2000, 3000) })
      s = trackReducer(s, { type: 'REMOVE_ZONE', id: 'a' })
      expect(s.ui.selection).toEqual({ kind: 'zone', id: 'b' })
    })

    it('SELECT and SET_TOOL are mutually exclusive', () => {
      let s = trackReducer(withTrack, { type: 'SET_TOOL', tool: 'zone' })
      s = trackReducer(s, { type: 'SELECT', selection: { kind: 'marker', id: 'm' } })
      expect(s.ui).toMatchObject({ tool: null, selection: { kind: 'marker', id: 'm' } })
      s = trackReducer(s, { type: 'SET_TOOL', tool: 'food' })
      expect(s.ui).toMatchObject({ tool: 'food', selection: null })
    })
  })

  it('ignores unknown actions', () => {
    // @ts-expect-error unknown action type
    expect(trackReducer(withTrack, { type: 'NOPE' })).toBe(withTrack)
  })
})
