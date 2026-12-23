import { describe, expect, it } from 'vitest'
import { initialAppState } from '../state/trackReducer'
import type { AppState, FeedMarker, PaceZone, Track } from '../types/track'
import { hasElevation } from './geo'
import { hasPlanToKeep, planContents, undoneText } from './routeChange'

const track: Track = {
  id: 't1',
  name: 'Test',
  source: 'gpx',
  points: [],
  totalDistanceMeters: 10_000,
  totalElevationGainMeters: 0,
  createdAt: '2026-01-01T00:00:00.000Z',
}
const zone: PaceZone = { id: 'z', startDistanceMeters: 0, endDistanceMeters: 1000, paceSecPerKm: 690 }
const food: FeedMarker = { id: 'm', type: 'food', distanceMeters: 13_000 }
const bare: AppState = { ...initialAppState, track, planName: 'Test' }

describe('planContents', () => {
  it('lists what a route change would keep', () => {
    const full: AppState = {
      ...bare,
      zones: [zone],
      markers: [food, { ...food, id: 'm2' }],
      planNotes: 'frontal',
      settings: {
        ...bare.settings,
        globalPaceSecPerKm: 510,
        raceTime: '08:30',
        nutrition: { ...bare.settings.nutrition, carbsPerHour: 60 },
      },
    }
    expect(planContents(full)).toEqual([
      '1 zona',
      '2 avituallamientos',
      'ritmo 8:30/km',
      'salida',
      'hidratos',
      'notas',
    ])
    expect(hasPlanToKeep(full)).toBe(true)
  })

  it('has nothing to ask about without a route, or with only the route', () => {
    expect(hasPlanToKeep(initialAppState)).toBe(false)
    expect(hasPlanToKeep(bare)).toBe(false)
    expect(hasPlanToKeep({ ...bare, planName: 'Mi carrera' })).toBe(true)
  })
})

describe('undoneText', () => {
  const now = { track, zones: [zone], markers: [food], plan: bare.settings }
  const text = (before: Partial<typeof now>) => undoneText(now, { ...now, ...before })

  it('names the zone or feed that came back, left or changed', () => {
    expect(undoneText({ ...now, zones: [] }, now)).toBe('Zona 11:30/km: recuperada')
    expect(text({ zones: [] })).toBe('Zona 11:30/km: quitada')
    expect(text({ zones: [{ ...zone, paceSecPerKm: 600 }] })).toBe('Zona 10:00/km: como estaba')
    expect(text({ markers: [] })).toBe('Comida · km 13,0: quitada')
  })

  it('names the route and the plan settings', () => {
    expect(text({ track: { ...track, id: 't0' } })).toBe('Ruta y plan anteriores recuperados')
    expect(undoneText(now, { ...now, track: null })).toBe('Ruta quitada')
    expect(text({ plan: { ...now.plan, globalPaceSecPerKm: 360 } })).toBe('Ritmo objetivo: vuelve a 6:00/km')
    expect(undoneText({ ...now, plan: { ...now.plan, globalPaceSecPerKm: 360 } }, now)).toBe(
      'Sin ritmo objetivo, como antes',
    )
    expect(text({ plan: { ...now.plan, raceTime: '09:00' } })).toBe('Salida: como estaba')
    expect(text({ plan: { ...now.plan, nutrition: { ...now.plan.nutrition } } })).toBe(
      'Hidratos: como estaban',
    )
    expect(text({})).toBe('Último cambio deshecho')
  })
})

describe('hasElevation', () => {
  it('is false only when every point is at zero', () => {
    const at = (ele: number) => ({ lat: 0, lon: 0, ele, distance: 0 })
    expect(hasElevation([at(0), at(0)])).toBe(false)
    expect(hasElevation([at(0), at(3)])).toBe(true)
  })
})
