import { describe, expect, it } from 'vitest'
import { GRADE_BANDS, gradeBandIndex } from './gradeColors'

describe('gradeBandIndex', () => {
  it('maps grades to their band, lower bound inclusive', () => {
    expect(GRADE_BANDS[gradeBandIndex(-20)].label).toBe('bajada fuerte')
    expect(GRADE_BANDS[gradeBandIndex(-5)].label).toBe('bajada')
    expect(GRADE_BANDS[gradeBandIndex(0)].label).toBe('llano')
    expect(GRADE_BANDS[gradeBandIndex(3)].label).toBe('3–6 %')
    expect(GRADE_BANDS[gradeBandIndex(9.9)].label).toBe('6–10 %')
    expect(GRADE_BANDS[gradeBandIndex(12)].label).toBe('10–15 %')
    expect(GRADE_BANDS[gradeBandIndex(40)].label).toBe('+15 %')
  })
})
