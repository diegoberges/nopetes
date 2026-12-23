import { describe, expect, it } from 'vitest'
import type { TrackPoint } from '../types/track'
import { overpassQuery, poiLabel, poisAlongRoute, spaceOut, type OverpassElement } from './pois'

// A straight 2 km route heading east along latitude 40 (1 point every ~85 m).
const points: TrackPoint[] = Array.from({ length: 25 }, (_, i) => ({
  lat: 40,
  lon: -3 + i * 0.001,
  ele: 1000,
  distance: i * 85.2,
}))

const node = (id: number, lat: number, lon: number, tags: Record<string, string>): OverpassElement => ({
  type: 'node',
  id,
  lat,
  lon,
  tags,
})

describe('poisAlongRoute', () => {
  it('keeps water, peaks and passes near the route, placed along it', () => {
    const pois = poisAlongRoute(
      [
        node(1, 40.0005, -2.99, { amenity: 'drinking_water', name: 'Fuente del Pino' }), // ~55 m off
        node(2, 40.0015, -2.995, { natural: 'peak', name: 'Peña', ele: '1420' }), // ~165 m off
        node(3, 40.01, -2.99, { natural: 'spring' }), // ~1.1 km off: dropped
        node(4, 40.0001, -2.98, { natural: 'spring', drinking_water: 'no' }), // not drinkable
        node(5, 40.0002, -2.985, { natural: 'saddle' }),
      ],
      points,
    )
    expect(pois.map((p) => [p.kind, poiLabel(p)])).toEqual([
      ['peak', 'Peña'],
      ['water', 'Fuente del Pino'],
      ['pass', 'Collado'],
    ])
    expect(pois[0].ele).toBe(1420)
    expect(pois[1].offset).toBeGreaterThan(40)
    expect(pois[1].offset).toBeLessThan(70)
    expect(pois[1].distance).toBeCloseTo(10 * 85.2, 0)
  })

  it('marks as minor the nameless summits and the passes you do not cross', () => {
    const pois = poisAlongRoute(
      [
        node(1, 40.0005, -2.998, { natural: 'peak' }),
        node(2, 40.0005, -2.995, { natural: 'peak', name: 'Peña' }),
        node(3, 40.0002, -2.99, { natural: 'saddle' }), // ~22 m off
        node(4, 40.001, -2.985, { natural: 'saddle', name: 'Collado Alto' }), // ~111 m off
        node(5, 40.001, -2.98, { natural: 'spring' }),
      ],
      points,
    )
    expect(pois.map((p) => p.minor)).toEqual([true, false, false, true, false])
  })

  it('leaves out water already covered by a planned drink', () => {
    const water = [node(1, 40.0002, -2.99, { amenity: 'drinking_water' })]
    expect(poisAlongRoute(water, points, [10 * 85.2 + 40])).toHaveLength(0)
    expect(poisAlongRoute(water, points, [500])).toHaveLength(1)
  })
})

describe('spaceOut', () => {
  it('drops summits and passes that would overlap a better one, and never water', () => {
    const pois = poisAlongRoute(
      [
        node(1, 40.0001, -2.99, { natural: 'saddle' }),
        node(2, 40.0005, -2.99, { natural: 'peak', name: 'Peña' }),
        node(3, 40.0002, -2.99, { natural: 'spring' }),
        node(4, 40.0002, -2.98, { natural: 'saddle' }),
      ],
      points,
    )
    const kept = spaceOut(pois, (p) => ({ x: p.distance / 10, y: 0 }), 24)
    expect(kept.map((p) => p.id).sort()).toEqual(['node/2', 'node/3', 'node/4'])
  })
})

describe('overpassQuery', () => {
  it('asks for every kind inside the route box with a margin', () => {
    const q = overpassQuery(points)
    expect(q).toContain('node["amenity"="drinking_water"](39.99600,-3.00400,40.00400,-2.97200);')
    expect(q).toContain('["natural"="peak"]')
    expect(q).toMatch(/out body;$/)
  })
})
