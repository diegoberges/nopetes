import { describe, expect, it } from 'vitest'
import { GRADE_BANDS, gradeBandIndex, gradeRuns } from './gradeColors'

describe('gradeBandIndex', () => {
  it('maps grades to their band, lower bound inclusive', () => {
    expect(GRADE_BANDS[gradeBandIndex(-20)].label).toBe('< −8 %')
    expect(GRADE_BANDS[gradeBandIndex(-8)].label).toBe('−8 a −3 %')
    expect(GRADE_BANDS[gradeBandIndex(0)].label).toBe('llano')
    expect(GRADE_BANDS[gradeBandIndex(3)].label).toBe('3–6 %')
    expect(GRADE_BANDS[gradeBandIndex(8.9)].label).toBe('6–9 %')
    expect(GRADE_BANDS[gradeBandIndex(9)].label).toBe('9–12 %')
    expect(GRADE_BANDS[gradeBandIndex(13)].label).toBe('12–15 %')
    expect(GRADE_BANDS[gradeBandIndex(40)].label).toBe('> 15 %')
  })
})

describe('gradeRuns', () => {
  const distances = Array.from({ length: 21 }, (_, i) => i * 100) // 2 km, 100 m steps

  it('keeps long runs and folds short wiggles into their neighbour', () => {
    // 0-1 km flat, a 100 m bump at 8 %, then 900 m of 8 % climb.
    const grades = distances.map((_, i) => (i <= 10 ? 0 : 8))
    grades[5] = 8
    const runs = gradeRuns(distances, grades, 250)
    expect(runs.map((r) => [r.start, r.end, GRADE_BANDS[r.band].label])).toEqual([
      [0, 10, 'llano'],
      [10, 20, '6–9 %'],
    ])
  })

  it('folds a short first run forward and covers the whole route', () => {
    const grades = distances.map((_, i) => (i <= 1 ? -8 : 0))
    const runs = gradeRuns(distances, grades, 250)
    expect(runs).toHaveLength(1)
    expect([runs[0].start, runs[0].end]).toEqual([0, 20])
  })
})
