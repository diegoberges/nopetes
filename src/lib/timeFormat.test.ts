import { describe, expect, it } from 'vitest'
import { clockAt, formatHoursMinutes, tickStepMinutes } from './timeFormat'

describe('time tick helpers', () => {
  it('formats elapsed hours and minutes', () => {
    expect(formatHoursMinutes(1800)).toBe('0:30')
    expect(formatHoursMinutes(5400)).toBe('1:30')
    expect(formatHoursMinutes(36000)).toBe('10:00')
  })

  it('gives the clock time after the start, wrapping midnight', () => {
    expect(clockAt('2026-12-06T08:30', 5400)).toBe('10:00')
    expect(clockAt('2026-12-06T23:30', 3600)).toBe('00:30')
  })

  it('picks a round step that fits the width', () => {
    // 3.5 h over 900 px: 15 min = 64 px fits
    expect(tickStepMinutes(3.5 * 3600, 900)).toBe(15)
    // A 24 h ultra on a narrow screen needs wide steps
    expect(tickStepMinutes(24 * 3600, 400)).toBe(240)
    // A 20 min run on a wide screen: 5 min
    expect(tickStepMinutes(20 * 60, 1000)).toBe(5)
  })
})
