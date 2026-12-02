import { describe, expect, it } from 'vitest'
import type { TrackPoint } from '../types/track'
import { buildTcxCourse, courseFileName, courseStart } from './tcx'

function track(totalMeters: number, step = 100): TrackPoint[] {
  const points: TrackPoint[] = []
  for (let d = 0; d <= totalMeters; d += step) {
    points.push({ lat: 40 + d / 1e6, lon: -3 - d / 1e6, ele: 600 + d / 100, distance: d })
  }
  return points
}

const etaAt = (d: number) => (d / 1000) * 300 // 5:00/km
const start = new Date('2026-12-06T08:00:00Z')

function count(text: string, tag: string): number {
  return text.split(`<${tag}>`).length - 1
}

describe('buildTcxCourse', () => {
  it('writes the route with planned times and course points for feeds and zones', () => {
    const tcx = buildTcxCourse({
      name: 'Trail Sierra de Guadarrama 30K',
      points: track(10000),
      zones: [
        { id: 'z', startDistanceMeters: 2000, endDistanceMeters: 4000, paceSecPerKm: 420, label: 'Subida' },
      ],
      markers: [
        { id: 'a', type: 'drink', distanceMeters: 5000 },
        { id: 'b', type: 'food', distanceMeters: 7500, label: 'Gel & <bidón>' },
      ],
      etaAt,
      start,
    })
    expect(tcx).not.toBeNull()
    const text = tcx as string
    expect(text).toContain('<Name>Trail Sierra de</Name>') // 15 chars max
    expect(count(text, 'Trackpoint')).toBe(101)
    expect(text).toContain('<TotalTimeSeconds>3000</TotalTimeSeconds>')
    // Last trackpoint is at 50 minutes.
    expect(text).toContain('<Time>2026-12-06T08:50:00.000Z</Time>')
    expect(count(text, 'CoursePoint')).toBe(4)
    expect(text).toContain('<Name>Ritmo 7:00</Name>')
    expect(text).toContain('<Notes>Subida</Notes>')
    expect(text).toContain('<Name>Fin zona</Name>')
    expect(text).toContain('<PointType>Water</PointType>')
    expect(text).toContain('<Name>Gel &amp; &lt;bid</Name>')
    // Course points come in route order.
    expect(text.indexOf('Ritmo 7:00')).toBeLessThan(text.indexOf('<PointType>Water</PointType>'))
  })

  it('thins very dense tracks', () => {
    const tcx = buildTcxCourse({
      name: 'x',
      points: track(10000, 1),
      zones: [],
      markers: [],
      etaAt,
      start,
    }) as string
    expect(count(tcx, 'Trackpoint')).toBeLessThanOrEqual(3001)
    expect(tcx).toContain('<DistanceMeters>10000.0</DistanceMeters></Trackpoint>')
  })

  it('returns null when the plan cannot be timed', () => {
    expect(
      buildTcxCourse({ name: 'x', points: track(1000), zones: [], markers: [], etaAt: () => null, start }),
    ).toBeNull()
  })
})

describe('helpers', () => {
  it('uses the race start or 09:00 today', () => {
    expect(courseStart('2026-12-06T09:30').getHours()).toBe(9)
    expect(courseStart('2026-12-06T09:30').getMinutes()).toBe(30)
    const fallback = courseStart(null, new Date(2026, 0, 1, 15, 0))
    expect([fallback.getHours(), fallback.getMinutes(), fallback.getDate()]).toEqual([9, 0, 1])
  })

  it('makes a safe file name', () => {
    expect(courseFileName('Trail Sierra de Guadarrama 30K')).toBe('trail-sierra-de-guadarrama-30k.tcx')
    expect(courseFileName('Media Maratón · León')).toBe('media-maraton-leon.tcx')
    expect(courseFileName('***')).toBe('recorrido.tcx')
  })

  it('sends carbohydrate takes as food course points', () => {
    const tcx = buildTcxCourse({
      name: 'Test',
      points: track(10000),
      zones: [],
      markers: [],
      intakes: [{ distance: 6000, grams: 30, salt: false }],
      etaAt,
      start,
    })!
    expect(tcx).toContain('<Name>Toma 30g</Name>')
    expect(tcx).toContain('<PointType>Food</PointType>')
    expect(tcx).toContain('<Notes>30 g de hidratos</Notes>')
  })
})
