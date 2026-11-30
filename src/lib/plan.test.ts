import { describe, expect, it } from 'vitest'
import type { PaceZone } from '../types/track'
import {
  distanceAtElapsed,
  elapsedSecondsAt,
  formatClock,
  paceAtDistance,
  paceForTotalTime,
  planSegments,
} from './plan'
import { buildEffortProfile } from './terrain'
import type { TrackPoint } from '../types/track'

const zone = (start: number, end: number, pace: number): PaceZone => ({
  id: `${start}-${end}`,
  startDistanceMeters: start,
  endDistanceMeters: end,
  paceSecPerKm: pace,
})

describe('paceAtDistance', () => {
  const zones = [zone(1000, 2000, 240)]

  it('uses the zone pace inside a zone (start inclusive, end exclusive)', () => {
    expect(paceAtDistance(1000, zones, 300)).toBe(240)
    expect(paceAtDistance(1999, zones, 300)).toBe(240)
    expect(paceAtDistance(2000, zones, 300)).toBe(300)
  })

  it('falls back to the global pace, or null without one', () => {
    expect(paceAtDistance(500, zones, 300)).toBe(300)
    expect(paceAtDistance(500, zones, null)).toBeNull()
  })
})

describe('elapsedSecondsAt', () => {
  it('uses the global pace when there are no zones', () => {
    expect(elapsedSecondsAt(5000, [], 300)).toBe(1500)
  })

  it('returns 0 at the start', () => {
    expect(elapsedSecondsAt(0, [], null)).toBe(0)
  })

  it('integrates zone and global paces', () => {
    // 1 km @ 300 + 1 km @ 240 + 1 km @ 300
    expect(elapsedSecondsAt(3000, [zone(1000, 2000, 240)], 300)).toBe(840)
  })

  it('stops partway through a zone', () => {
    // 1 km @ 300 + 0.5 km @ 240
    expect(elapsedSecondsAt(1500, [zone(1000, 2000, 240)], 300)).toBe(420)
  })

  it('handles unsorted zones', () => {
    const zones = [zone(2000, 3000, 360), zone(0, 1000, 240)]
    expect(elapsedSecondsAt(3000, zones, 300)).toBe(240 + 300 + 360)
  })

  it('ignores empty or inverted zones', () => {
    expect(elapsedSecondsAt(1000, [zone(500, 500, 100), zone(800, 600, 100)], 300)).toBe(300)
  })

  it('returns null when a gap has no pace', () => {
    expect(elapsedSecondsAt(3000, [zone(1000, 2000, 240)], null)).toBeNull()
  })

  it('is fully covered by zones without a global pace', () => {
    expect(elapsedSecondsAt(2000, [zone(0, 1000, 240), zone(1000, 2000, 300)], null)).toBe(540)
  })
})

describe('formatClock', () => {
  it('formats minutes and hours', () => {
    expect(formatClock(0)).toBe('0:00')
    expect(formatClock(65)).toBe('1:05')
    expect(formatClock(3725)).toBe('1:02:05')
  })
})

/** 1 km flat, 1 km at +8 %, 1 km at -8 %, 1 km flat. One point every 10 m. */
function hillyTrack(): TrackPoint[] {
  const pts: TrackPoint[] = []
  let ele = 0
  for (let d = 0; d <= 4000; d += 10) {
    if (d > 0 && d <= 1000) ele += 0
    else if (d > 1000 && d <= 2000) ele += 0.8
    else if (d > 2000 && d <= 3000) ele -= 0.8
    pts.push({ lat: 0, lon: 0, ele, distance: d })
  }
  return pts
}

describe('planSegments', () => {
  it('covers the whole route with zones and global-pace gaps', () => {
    expect(planSegments([zone(1000, 2000, 240)], 300, 3000)).toEqual([
      { start: 0, end: 1000, pace: 300 },
      { start: 1000, end: 2000, pace: 240 },
      { start: 2000, end: 3000, pace: 300 },
    ])
  })

  it('clips zones to the route', () => {
    expect(planSegments([zone(2500, 5000, 240)], null, 3000)).toEqual([
      { start: 0, end: 2500, pace: null },
      { start: 2500, end: 3000, pace: 240 },
    ])
  })
})

describe('terrain-adjusted timing', () => {
  const effort = buildEffortProfile(hillyTrack())

  it('keeps the total time of the plan', () => {
    expect(elapsedSecondsAt(4000, [], 300, effort)).toBeCloseTo(1200, 6)
    const zones = [zone(1000, 3000, 270)]
    expect(elapsedSecondsAt(4000, zones, 300, effort)).toBeCloseTo(300 + 540 + 300, 6)
  })

  it('keeps each stretch total but spends more time on the climb than the descent', () => {
    const zones = [zone(1000, 3000, 270)]
    const atTop = elapsedSecondsAt(2000, zones, 300, effort)!
    const atBottom = elapsedSecondsAt(3000, zones, 300, effort)!
    expect(atBottom - 300).toBeCloseTo(540, 6)
    const climb = atTop - 300
    const descent = atBottom - atTop
    expect(climb).toBeGreaterThan(270)
    expect(descent).toBeLessThan(270)
  })

  it('pace is slower uphill and faster downhill than the average', () => {
    const up = paceAtDistance(1500, [], 300, effort)!
    const down = paceAtDistance(2500, [], 300, effort)!
    expect(up).toBeGreaterThan(300)
    expect(down).toBeLessThan(300)
  })

  it('is monotonic along the route', () => {
    let prev = -1
    for (let d = 0; d <= 4000; d += 50) {
      const t = elapsedSecondsAt(d, [], 300, effort)!
      expect(t).toBeGreaterThanOrEqual(prev)
      prev = t
    }
  })
})

describe('distanceAtElapsed', () => {
  const etaAt = (d: number) => elapsedSecondsAt(d, [], 300)

  it('inverts the elapsed time', () => {
    expect(distanceAtElapsed(600, 5000, etaAt)).toBeCloseTo(2000, 0)
  })

  it('clamps to the route and handles untimed plans', () => {
    expect(distanceAtElapsed(-5, 5000, etaAt)).toBe(0)
    expect(distanceAtElapsed(1e9, 5000, etaAt)).toBe(5000)
    expect(distanceAtElapsed(10, 5000, (d) => elapsedSecondsAt(d, [], null))).toBeNull()
  })
})

describe('paceForTotalTime', () => {
  const zone: PaceZone = { id: 'z', startDistanceMeters: 2000, endDistanceMeters: 4000, paceSecPerKm: 420 }

  it('without zones is the average pace', () => {
    expect(paceForTotalTime(3000, [], 10000)).toBe(300)
  })

  it('takes the zones time out and spreads the rest over the free distance', () => {
    // 2 km at 7:00 = 840 s; the other 8 km must take 3000 - 840 = 2160 s → 4:30/km.
    const pace = paceForTotalTime(3000, [zone], 10000)
    expect(pace).toBe(270)
    expect(elapsedSecondsAt(10000, [zone], pace)).toBeCloseTo(3000, 6)
  })

  it('keeps the total with terrain adjustment on', () => {
    const points: TrackPoint[] = Array.from({ length: 101 }, (_, i) => ({
      lat: 40,
      lon: -3 + i / 1000,
      ele: 600 + 80 * Math.sin(i / 8),
      distance: i * 100,
    }))
    const effort = buildEffortProfile(points)
    const pace = paceForTotalTime(3000, [zone], 10000)
    expect(elapsedSecondsAt(10000, [zone], pace, effort)).toBeCloseTo(3000, 3)
  })

  it('is null when zones cover the route or already take longer', () => {
    const all: PaceZone = { ...zone, startDistanceMeters: 0, endDistanceMeters: 10000 }
    expect(paceForTotalTime(3000, [all], 10000)).toBeNull()
    expect(paceForTotalTime(600, [zone], 10000)).toBeNull()
  })
})
