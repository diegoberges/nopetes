import { describe, expect, it } from 'vitest'
import type { PaceZone } from '../types/track'
import { DEFAULT_ZONE_LENGTH_METERS, freeGapAt, zoneRangeFromDrag } from './zones'

const zone = (start: number, end: number): PaceZone => ({
  id: `${start}`,
  startDistanceMeters: start,
  endDistanceMeters: end,
  paceSecPerKm: 300,
})

const TOTAL = 10_000

describe('freeGapAt', () => {
  it('is the whole track without zones', () => {
    expect(freeGapAt([], 500, TOTAL)).toEqual({ start: 0, end: TOTAL })
  })

  it('is bounded by the surrounding zones', () => {
    const zones = [zone(1000, 2000), zone(5000, 6000)]
    expect(freeGapAt(zones, 3000, TOTAL)).toEqual({ start: 2000, end: 5000 })
    expect(freeGapAt(zones, 500, TOTAL)).toEqual({ start: 0, end: 1000 })
    expect(freeGapAt(zones, 8000, TOTAL)).toEqual({ start: 6000, end: TOTAL })
  })

  it('is null inside a zone (start inclusive, end exclusive)', () => {
    const zones = [zone(1000, 2000)]
    expect(freeGapAt(zones, 1000, TOTAL)).toBeNull()
    expect(freeGapAt(zones, 1500, TOTAL)).toBeNull()
    expect(freeGapAt(zones, 2000, TOTAL)).toEqual({ start: 2000, end: TOTAL })
  })
})

describe('zoneRangeFromDrag', () => {
  it('uses the dragged range in either direction', () => {
    expect(zoneRangeFromDrag([], 1000, 3000, TOTAL)).toEqual({ start: 1000, end: 3000 })
    expect(zoneRangeFromDrag([], 3000, 1000, TOTAL)).toEqual({ start: 1000, end: 3000 })
  })

  it('clamps the drag to the free gap', () => {
    const zones = [zone(4000, 5000)]
    expect(zoneRangeFromDrag(zones, 3000, 7000, TOTAL)).toEqual({ start: 3000, end: 4000 })
    expect(zoneRangeFromDrag(zones, 6000, -500, TOTAL)).toEqual({ start: 5000, end: 6000 })
  })

  it('creates a default-length zone on click', () => {
    expect(zoneRangeFromDrag([], 2000, 2010, TOTAL)).toEqual({
      start: 2000,
      end: 2000 + DEFAULT_ZONE_LENGTH_METERS,
    })
  })

  it('shortens a click zone that would run into the next zone', () => {
    expect(zoneRangeFromDrag([zone(2500, 3000)], 2000, 2000, TOTAL)).toEqual({ start: 2000, end: 2500 })
  })

  it('shifts a click zone back when clicking right at the end of a gap', () => {
    expect(zoneRangeFromDrag([], TOTAL - 5, TOTAL - 5, TOTAL)).toEqual({
      start: TOTAL - DEFAULT_ZONE_LENGTH_METERS,
      end: TOTAL,
    })
  })

  it('returns null when starting inside a zone or in a tiny gap', () => {
    expect(zoneRangeFromDrag([zone(1000, 2000)], 1500, 3000, TOTAL)).toBeNull()
    expect(zoneRangeFromDrag([zone(0, 1000), zone(1010, 2000)], 1005, 1005, TOTAL)).toBeNull()
  })
})
