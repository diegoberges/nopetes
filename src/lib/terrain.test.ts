import { describe, expect, it } from 'vitest'
import type { TrackPoint } from '../types/track'
import { buildEffortProfile, effortAt, factorAt, gradeFactor, segmentGrades } from './terrain'

/** Straight track: `grade` percent over its whole length, one point every `step` meters. */
function track(lengthMeters: number, grade: number | ((d: number) => number), step = 10): TrackPoint[] {
  const points: TrackPoint[] = []
  let ele = 100
  for (let d = 0; d <= lengthMeters; d += step) {
    if (d > 0) ele += (typeof grade === 'function' ? grade(d) : grade) * (step / 100)
    points.push({ lat: 0, lon: 0, ele, distance: d })
  }
  return points
}

describe('gradeFactor', () => {
  it('is 1 on the flat', () => {
    expect(gradeFactor(0)).toBe(1)
  })

  it('is slower uphill and faster on moderate descents', () => {
    expect(gradeFactor(10)).toBeCloseTo(1.44, 2)
    expect(gradeFactor(-10)).toBeCloseTo(0.86, 2)
    expect(gradeFactor(5)).toBeGreaterThan(1)
    expect(gradeFactor(-5)).toBeLessThan(1)
  })

  it('steep descents stop paying off', () => {
    expect(gradeFactor(-20)).toBeGreaterThan(gradeFactor(-10))
  })

  it('clamps extreme grades and never goes below 0.8', () => {
    expect(gradeFactor(80)).toBe(gradeFactor(35))
    for (let g = -40; g <= 40; g++) expect(gradeFactor(g)).toBeGreaterThanOrEqual(0.8)
  })
})

describe('buildEffortProfile', () => {
  it('equals distance on a flat track', () => {
    const p = buildEffortProfile(track(1000, 0))
    expect(effortAt(p, 1000)).toBeCloseTo(1000, 6)
    expect(effortAt(p, 455)).toBeCloseTo(455, 6)
  })

  it('grows faster than distance on a climb', () => {
    const p = buildEffortProfile(track(1000, 10))
    expect(effortAt(p, 1000)).toBeCloseTo(1440, 0)
    expect(factorAt(p, 500)).toBeCloseTo(1.44, 2)
  })

  it('handles empty and single-point tracks', () => {
    expect(effortAt(buildEffortProfile([]), 50)).toBe(50)
    const single = buildEffortProfile(track(0, 0))
    expect(effortAt(single, 0)).toBe(0)
  })

  it('extrapolates past the end at the last factor', () => {
    const p = buildEffortProfile(track(1000, 0))
    expect(effortAt(p, 1100)).toBeCloseTo(1100, 6)
    expect(effortAt(p, -10)).toBeCloseTo(0, 6)
  })

  it('mixes climbs and descents', () => {
    // 500 m at +10 % then 500 m at -10 %
    const p = buildEffortProfile(track(1000, (d) => (d <= 500 ? 10 : -10)))
    const climb = effortAt(p, 500)
    const descent = effortAt(p, 1000) - climb
    expect(climb).toBeGreaterThan(descent)
    expect(factorAt(p, 250)).toBeCloseTo(1.44, 2)
    expect(factorAt(p, 750)).toBeCloseTo(0.86, 2)
  })
})

describe('segmentGrades', () => {
  it('measures a constant grade along a straight climb', () => {
    const grades = segmentGrades(track(1000, 8))
    expect(grades[50]).toBeCloseTo(8, 5)
    expect(grades[0]).toBe(grades[1])
  })

  it('is flat for a single point or a level track', () => {
    expect(segmentGrades(track(0, 0))).toEqual([0])
    expect(segmentGrades(track(500, 0)).every((g) => g === 0)).toBe(true)
  })
})
