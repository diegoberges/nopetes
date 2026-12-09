import { describe, expect, it } from 'vitest'
import type { TrackPoint } from '../types/track'
import {
  buildPlanRows,
  climbBetween,
  defaultSplitMeters,
  formatClimb,
  milestoneText,
  rowMilestonesText,
  planToText,
  waterSourceParts,
  waterSourceText,
} from './planSheet'

/** Flat-ish track, one point every 100 m, with a 100 m climb between km 2 and 3. */
function track(totalMeters: number): TrackPoint[] {
  const points: TrackPoint[] = []
  for (let d = 0; d <= totalMeters; d += 100) {
    const ele = d <= 2000 ? 100 : d <= 3000 ? 100 + (d - 2000) / 10 : 200 - Math.min(d - 3000, 500) / 10
    points.push({ lat: 0, lon: 0, ele, distance: d })
  }
  return points
}

const PACE = 300 // 5:00/km, no zones → eta = distance/1000 * 300
const etaAt = (d: number) => (d / 1000) * PACE

describe('climbBetween', () => {
  it('adds up climb and descent within the range', () => {
    const points = track(5000)
    expect(climbBetween(points, 0, 2000)).toEqual({ gain: 0, loss: 0 })
    const c = climbBetween(points, 2000, 3500)
    expect(c.gain).toBeCloseTo(100, 5)
    expect(c.loss).toBeCloseTo(50, 5)
  })
})

describe('buildPlanRows', () => {
  it('has start, 5 km splits and finish', () => {
    const rows = buildPlanRows({
      points: track(12000),
      total: 12000,
      zones: [],
      markers: [],
      etaAt,
      splitEveryMeters: 5000,
    })
    expect(rows.map((r) => r.distance)).toEqual([0, 5000, 10000, 12000])
    expect(rows[0].milestones).toEqual([{ kind: 'start' }])
    expect(rows.at(-1)?.milestones).toEqual([{ kind: 'finish' }])
    expect(rows[1].legSeconds).toBe(1500)
    expect(rows[1].legPace).toBe(300)
    expect(rows[1].gain).toBeCloseTo(100, 5)
  })

  it('interleaves feeds and zone boundaries, and drops splits next to them', () => {
    const rows = buildPlanRows({
      points: track(12000),
      total: 12000,
      zones: [
        { id: 'z', startDistanceMeters: 2000, endDistanceMeters: 4900, paceSecPerKm: 420, label: 'Subida' },
      ],
      markers: [{ id: 'm', type: 'drink', distanceMeters: 8000 }],
      etaAt,
      splitEveryMeters: 5000,
    })
    expect(rows.map((r) => r.distance)).toEqual([0, 2000, 4900, 8000, 10000, 12000])
    expect(rows[1].milestones).toEqual([{ kind: 'zone-start', id: 'z', pace: 420, note: 'Subida' }])
    expect(rows[2].milestones).toEqual([{ kind: 'zone-end', id: 'z' }])
  })

  it('groups milestones at the same spot, zone end before the next start', () => {
    const rows = buildPlanRows({
      points: track(6000),
      total: 6000,
      zones: [
        { id: 'b', startDistanceMeters: 3000, endDistanceMeters: 4000, paceSecPerKm: 360 },
        { id: 'a', startDistanceMeters: 1000, endDistanceMeters: 3000, paceSecPerKm: 330 },
      ],
      markers: [{ id: 'm', type: 'food', distanceMeters: 3000 }],
      etaAt,
    })
    const at3k = rows.find((r) => r.distance === 3000)
    expect(at3k?.milestones.map((m) => m.kind)).toEqual(['zone-end', 'feed', 'zone-start'])
  })

  it('leaves timing empty when the plan cannot be timed', () => {
    const rows = buildPlanRows({
      points: track(6000),
      total: 6000,
      zones: [],
      markers: [],
      etaAt: () => null,
    })
    expect(rows.every((r) => r.eta === null && r.legPace === null)).toBe(true)
  })
})

describe('split interval', () => {
  it('defaults to every km up to a half marathon, 5 km beyond', () => {
    expect(defaultSplitMeters(10000)).toBe(1000)
    expect(defaultSplitMeters(21097)).toBe(1000)
    expect(defaultSplitMeters(30000)).toBe(5000)
  })

  it('splits a 10K every km, merging only splits within 100 m of a milestone', () => {
    const rows = buildPlanRows({
      points: track(10000),
      total: 10000,
      zones: [],
      markers: [
        { id: 'a', type: 'drink', distanceMeters: 3050 },
        { id: 'b', type: 'food', distanceMeters: 5800 },
      ],
      etaAt,
    })
    expect(rows.map((r) => r.distance)).toEqual([
      0, 1000, 2000, 3050, 4000, 5000, 5800, 6000, 7000, 8000, 9000, 10000,
    ])
  })
})

describe('labels', () => {
  it('formats milestones and climb', () => {
    expect(milestoneText({ kind: 'feed', id: 'x', feedType: 'drink', note: 'Bidón' })).toBe('Agua · Bidón')
    expect(milestoneText({ kind: 'zone-start', id: 'x', pace: 420 })).toBe('Zona 7:00/km')
    expect(formatClimb(140.4, 19.6)).toBe('+140 −20')
    expect(formatClimb(0, 0)).toBe('')
  })
})

describe('planToText', () => {
  it('renders an aligned table with a summary line', () => {
    const rows = buildPlanRows({
      points: track(10000),
      total: 10000,
      zones: [],
      markers: [{ id: 'm', type: 'drink', distanceMeters: 2500 }],
      etaAt,
    })
    const text = planToText({
      title: 'Test 10K',
      raceStart: '2026-12-06T09:00',
      rows,
      totalDistance: 10000,
      totalGain: 100,
    })
    const lines = text.split('\n')
    expect(lines[0]).toBe('Test 10K · salida 2026-12-06 09:00')
    expect(lines[2]).toMatch(/^km\s+hora\s+acum\s+ritmo\s+desn\.$/)
    expect(text).toContain('09:13')
    expect(text).toContain('Agua')
    expect(lines.at(-1)).toBe('Total: 10,0 km · +100 m · 50:00 · 5:00/km')
  })

  it('adds a meteo column when weather text is given', () => {
    const rows = buildPlanRows({ points: track(2000), total: 2000, zones: [], markers: [], etaAt })
    const text = planToText({
      title: 'T',
      raceStart: null,
      rows,
      totalDistance: 2000,
      totalGain: 0,
      weatherText: () => '18° · 72 %',
    })
    expect(text.split('\n')[2]).toMatch(/meteo/)
    expect(text).toContain('18° · 72 %')
  })
})

describe('water sources', () => {
  it('get their own rows, between a zone end and the next start', () => {
    const rows = buildPlanRows({
      points: track(12000),
      total: 12000,
      zones: [],
      markers: [],
      etaAt,
      waterSources: [{ id: 'node/1', distance: 3300, name: 'Fuente del Pino', offset: 64 }],
    })
    const row = rows.find((r) => r.distance === 3300)
    expect(row?.milestones).toEqual([
      { kind: 'water-source', id: 'node/1', name: 'Fuente del Pino', offset: 64 },
    ])
    expect(milestoneText(row!.milestones[0])).toBe('Fuente del Pino (a 60 m)')
  })

  it('keep the distance as its own part and skip it when right on the route', () => {
    expect(waterSourceParts({ name: 'Manantial de la Fuenfría', offset: 84 })).toEqual({
      name: 'Manantial de la Fuenfría',
      where: '(a 80 m)',
    })
    expect(waterSourceText({ offset: 8 })).toBe('Fuente')
  })
})

describe('legs ignore water rows', () => {
  it('keeps the same leg pace and climb with or without fountains', () => {
    const base = { points: track(12000), total: 12000, zones: [], markers: [], etaAt, splitEveryMeters: 5000 }
    const without = buildPlanRows(base)
    const withWater = buildPlanRows({ ...base, waterSources: [{ id: 'w', distance: 2500, offset: 40 }] })
    const at5 = (rows: typeof without) => rows.find((r) => r.distance === 5000)!
    expect(at5(withWater).legPace).toBeCloseTo(at5(without).legPace!, 6)
    expect(at5(withWater).gain).toBeCloseTo(at5(without).gain, 6)
    const water = withWater.find((r) => r.distance === 2500)!
    expect([water.legPace, water.gain, water.loss]).toEqual([null, 0, 0])
  })
})

describe('fountains never reshape the plan', () => {
  it('keeps the split rows a fountain sits next to', () => {
    const base = { points: track(12000), total: 12000, zones: [], markers: [], etaAt, splitEveryMeters: 5000 }
    const plan = (rows: ReturnType<typeof buildPlanRows>) =>
      rows.filter((r) => !r.milestones.every((m) => m.kind === 'water-source') || r.milestones.length === 0)
    const without = buildPlanRows(base)
    const withWater = buildPlanRows({ ...base, waterSources: [{ id: 'w', distance: 5080, offset: 40 }] })
    expect(plan(withWater).map((r) => [r.distance, r.legPace, r.gain])).toEqual(
      without.map((r) => [r.distance, r.legPace, r.gain]),
    )
  })
})

describe('carbohydrate takes', () => {
  const base = { points: track(12000), total: 12000, zones: [], markers: [], etaAt, splitEveryMeters: 5000 }

  it('get a row of their own when no plan row is within 90 seconds', () => {
    const without = buildPlanRows(base)
    // 5:00/km: km 3.5 is at 17:30, 7:30 from the nearest row (km 5 at 25:00).
    const withTakes = buildPlanRows({
      ...base,
      intakes: [{ index: 1, distance: 3500, seconds: 1050, grams: 30, salt: false }],
    })
    const take = withTakes.find((r) => r.milestones.some((m) => m.kind === 'intake'))
    expect(take?.distance).toBe(3500)
    expect(take?.legPace).toBeNull()
    expect(milestoneText(take!.milestones[0])).toBe('Toma 1 · 30 g de hidratos')
    expect(withTakes.filter((r) => r !== take).map((r) => [r.distance, r.legPace, r.gain])).toEqual(
      without.map((r) => [r.distance, r.legPace, r.gain]),
    )
  })

  it('go on the nearest plan row within 90 seconds', () => {
    // 26:00 is 1 min after km 5 (25:00): written on that row, no new line.
    const rows = buildPlanRows({
      ...base,
      intakes: [{ index: 1, distance: 5200, seconds: 1560, grams: 30, salt: false }],
    })
    expect(rows).toHaveLength(buildPlanRows(base).length)
    const km5 = rows.find((r) => r.distance === 5000)!
    expect(km5.milestones.map((m) => m.kind)).toEqual(['intake'])
    expect(km5.legPace).not.toBeNull()
    expect(km5.split).toBe(true)
    expect(rowMilestonesText(km5)).toBe('Parcial · Toma 1 · 30 g de hidratos')
  })

  it('keep their own row two minutes away from a split', () => {
    // 27:00 is 2 min after km 5: its own row at km 5.4, where the map and the watch put it.
    const rows = buildPlanRows({
      ...base,
      intakes: [{ index: 1, distance: 5400, seconds: 1620, grams: 30, salt: false }],
    })
    expect(rows.find((r) => r.milestones.some((m) => m.kind === 'intake'))?.distance).toBe(5400)
  })
})

describe('planToText notes', () => {
  it('appends trimmed notes when provided and omits them when empty', () => {
    const points = track(5000)
    const rows = buildPlanRows({
      points,
      total: 5000,
      zones: [],
      markers: [],
      etaAt,
    })
    const without = planToText({
      title: 'Mi plan',
      notes: '   ',
      raceStart: null,
      rows,
      totalDistance: 5000,
      totalGain: 0,
    })
    expect(without).not.toContain('Notas:')

    const withNotes = planToText({
      title: 'Mi plan',
      notes: 'Llevar cortavientos en km 30',
      raceStart: null,
      rows,
      totalDistance: 5000,
      totalGain: 0,
    })
    expect(withNotes).toContain('Notas:\nLlevar cortavientos en km 30')
  })
})
