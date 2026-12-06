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
  it('LOAD_TRACK into an empty app starts a clean plan and closes the import panel', () => {
    const dirty: AppState = {
      ...initialAppState,
      hoverDistanceMeters: 10,
      ui: { importPanelOpen: true, tool: 'food', selection: null, notice: null },
    }
    const next = trackReducer(dirty, { type: 'LOAD_TRACK', track })
    expect(next.track).toBe(track)
    expect(next.zones).toEqual([])
    expect(next.markers).toEqual([])
    expect(next.hoverDistanceMeters).toBeNull()
    expect(next.ui).toEqual({ importPanelOpen: false, tool: null, selection: null, notice: null })
    expect(next.history).toEqual([])
  })

  it('LOAD_TRACK over a route keeps the plan, clamped to the new distance, and can be undone', () => {
    const planned: AppState = {
      ...withTrack,
      zones: [zone('in', 1000, 2000), zone('cut', 4000, 9000), zone('gone', 6000, 8000)],
      markers: [marker('m1', 3000), marker('m2', 7000)],
    }
    const shorter: Track = { ...track, id: 't2', totalDistanceMeters: 5000 }
    const next = trackReducer(planned, { type: 'LOAD_TRACK', track: shorter })
    expect(next.track).toBe(shorter)
    expect(next.zones.map((z) => [z.id, z.endDistanceMeters])).toEqual([
      ['in', 2000],
      ['cut', 5000],
    ])
    expect(next.markers.map((m) => m.id)).toEqual(['m1'])
    expect(next.ui.notice?.text).toBe('Ruta cambiada: se mantienen 2 zonas y 1 avituallamiento')

    const undone = trackReducer(next, { type: 'UNDO' })
    expect(undone.track).toBe(track)
    expect(undone.zones).toBe(planned.zones)
    expect(undone.markers).toBe(planned.markers)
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
    s = trackReducer(s, { type: 'SET_MAP_LAYER', layer: 'fountains', on: false })
    s = trackReducer(s, { type: 'SET_NUTRITION', patch: { carbsPerHour: 60 } })
    s = trackReducer(s, { type: 'SET_NUTRITION', patch: { everyMin: 60 } })
    expect(s.settings).toEqual({
      mapStyle: 'trail',
      mapLayers: { relief: true, fountains: false, peaks: true, intakes: true, wind: true, weather: true },
      globalPaceSecPerKm: 330,
      terrainAdjust: false,
      raceDate: '2026-12-06',
      raceTime: '08:30',
      nutrition: { carbsPerHour: 60, everyMin: 60, saltEveryHour: false },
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

  describe('undo', () => {
    it('undoes add, edit and remove one step at a time', () => {
      let s = trackReducer(withTrack, { type: 'ADD_ZONE', zone: zone('a', 0, 1000) })
      s = trackReducer(s, { type: 'UPDATE_ZONE', id: 'a', patch: { paceSecPerKm: 250 } })
      s = trackReducer(s, { type: 'REMOVE_ZONE', id: 'a' })
      expect(s.ui.notice).toMatchObject({ struck: 'Zona 4:10', text: 'eliminada' })
      s = trackReducer(s, { type: 'UNDO' })
      expect(s.zones[0].paceSecPerKm).toBe(250)
      s = trackReducer(s, { type: 'UNDO' })
      expect(s.zones[0].paceSecPerKm).toBe(300)
      s = trackReducer(s, { type: 'UNDO' })
      expect(s.zones).toEqual([])
      expect(trackReducer(s, { type: 'UNDO' })).toBe(s)
    })

    it('keeps the selection only if it still exists after undoing', () => {
      let s = trackReducer(withTrack, { type: 'ADD_ZONE', zone: zone('z', 0, 1000) })
      s = trackReducer(s, { type: 'ADD_MARKER', marker: marker('m', 2000) })
      const select = (state: AppState, selection: NonNullable<AppState['ui']['selection']>) =>
        trackReducer(state, { type: 'SELECT', selection })

      // Undoing ADD_MARKER removes the marker, so its selection is dropped; the zone survives.
      expect(trackReducer(select(s, { kind: 'marker', id: 'm' }), { type: 'UNDO' }).ui.selection).toBeNull()
      expect(trackReducer(select(s, { kind: 'zone', id: 'z' }), { type: 'UNDO' }).ui.selection).toEqual({
        kind: 'zone',
        id: 'z',
      })
      // A water source isn't part of the plan: undo never clears it.
      expect(trackReducer(select(s, { kind: 'poi', id: 'w' }), { type: 'UNDO' }).ui.selection).toEqual({
        kind: 'poi',
        id: 'w',
      })
    })

    it('a drag is one step: checkpoint, then gesture updates', () => {
      let s = trackReducer(withTrack, { type: 'ADD_MARKER', marker: marker('m', 1000) })
      s = trackReducer(s, { type: 'CHECKPOINT' })
      for (const d of [1100, 1200, 1300]) {
        s = trackReducer(s, { type: 'UPDATE_MARKER', id: 'm', patch: { distanceMeters: d }, gesture: true })
      }
      s = trackReducer(s, { type: 'UNDO' })
      expect(s.markers[0].distanceMeters).toBe(1000)
    })

    it('skips steps that changed nothing (a click without a drag)', () => {
      let s = trackReducer(withTrack, { type: 'ADD_MARKER', marker: marker('m', 1000) })
      s = trackReducer(s, { type: 'UPDATE_MARKER', id: 'm', patch: { distanceMeters: 2000 } })
      s = trackReducer(s, { type: 'CHECKPOINT' })
      s = trackReducer(s, { type: 'UPDATE_MARKER', id: 'm', patch: { label: undefined } })
      s = trackReducer(s, { type: 'UNDO' })
      expect(s.markers[0].distanceMeters).toBe(1000)
    })

    it('undoes pace, start and nutrition changes, and says when the pace changed', () => {
      let s = trackReducer(withTrack, { type: 'SET_GLOBAL_PACE', paceSecPerKm: 360 })
      expect(s.ui.notice).toBeNull()
      s = trackReducer(s, { type: 'SET_GLOBAL_PACE', paceSecPerKm: 328 })
      expect(s.ui.notice).toMatchObject({ struck: 'Ritmo 6:00', text: '→ 5:28/km' })
      s = trackReducer(s, { type: 'SET_RACE_TIME', raceTime: '08:30' })
      s = trackReducer(s, { type: 'SET_NUTRITION', patch: { carbsPerHour: 60 } })
      s = trackReducer(s, { type: 'UNDO' })
      expect(s.settings.nutrition.carbsPerHour).toBeNull()
      s = trackReducer(s, { type: 'UNDO' })
      expect(s.settings.raceTime).toBeNull()
      s = trackReducer(s, { type: 'UNDO' })
      expect(s.settings.globalPaceSecPerKm).toBe(360)
    })

    it('restores a cleared route and its plan', () => {
      let s = trackReducer(withTrack, { type: 'ADD_ZONE', zone: zone('a', 0, 1000) })
      s = trackReducer(s, { type: 'CLEAR_TRACK' })
      expect(s.track).toBeNull()
      s = trackReducer(s, { type: 'UNDO' })
      expect(s.track).toBe(track)
      expect(s.zones.map((z) => z.id)).toEqual(['a'])
    })
  })

  it('ignores unknown actions', () => {
    // @ts-expect-error unknown action type
    expect(trackReducer(withTrack, { type: 'NOPE' })).toBe(withTrack)
  })
})
