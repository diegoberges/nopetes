import { describe, expect, it } from 'vitest'
import type { PaceZone } from '../types/track'
import { elapsedSecondsAt, formatClock, paceAtDistance } from './plan'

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
