import { describe, expect, it } from 'vitest'
import {
  comparePace,
  formatDistance,
  formatDuration,
  formatElevation,
  formatKm,
  formatPace,
  parseKm,
  parsePace,
  parsePaceInput,
  parseTimeOfDay,
} from './pace'

describe('formatPace', () => {
  it('formats seconds per km as m:ss', () => {
    expect(formatPace(330)).toBe('5:30')
    expect(formatPace(245)).toBe('4:05')
    expect(formatPace(600)).toBe('10:00')
  })

  it('rounds to the nearest second', () => {
    expect(formatPace(299.6)).toBe('5:00')
  })
})

describe('parsePace', () => {
  it('parses m:ss and mm:ss', () => {
    expect(parsePace('5:30')).toBe(330)
    expect(parsePace('10:05')).toBe(605)
    expect(parsePace('  4:00 ')).toBe(240)
  })

  it('rejects invalid input', () => {
    expect(parsePace('5:60')).toBeNull()
    expect(parsePace('5')).toBeNull()
    expect(parsePace('abc')).toBeNull()
    expect(parsePace('123:00')).toBeNull()
  })

  it('round-trips with formatPace', () => {
    expect(parsePace(formatPace(347))).toBe(347)
  })
})

describe('parsePaceInput', () => {
  it('maps invalid input to undefined', () => {
    expect(parsePaceInput('5:30')).toBe(330)
    expect(parsePaceInput('nope')).toBeUndefined()
  })
})

describe('comparePace', () => {
  it('returns unknown without a global pace', () => {
    expect(comparePace(300, null)).toBe('unknown')
  })

  it('treats paces within the deadband as even', () => {
    expect(comparePace(302, 300)).toBe('even')
    expect(comparePace(297, 300)).toBe('even')
  })

  it('lower sec/km is faster, higher is slower', () => {
    expect(comparePace(280, 300)).toBe('faster')
    expect(comparePace(320, 300)).toBe('slower')
  })

  it('honours a custom deadband', () => {
    expect(comparePace(310, 300, 10)).toBe('even')
    expect(comparePace(310, 300, 0)).toBe('slower')
  })
})

describe('formatting helpers', () => {
  it('formatDistance', () => {
    expect(formatDistance(1234)).toBe('1.23 km')
    expect(formatDistance(0)).toBe('0.00 km')
  })

  it('formatElevation', () => {
    expect(formatElevation(123.4)).toBe('123 m')
  })

  it('formatKm', () => {
    expect(formatKm(3)).toBe('3.00')
  })

  it('formatDuration under and over one hour', () => {
    expect(formatDuration(5000, 300)).toBe('25:00')
    expect(formatDuration(21097.5, 300)).toBe('1:45:29')
  })
})

describe('parseKm', () => {
  it('accepts both decimal separators', () => {
    expect(parseKm('2,5')).toBe(2.5)
    expect(parseKm('2.5')).toBe(2.5)
  })

  it('rejects negative and non-numeric input', () => {
    expect(parseKm('-1')).toBeUndefined()
    expect(parseKm('abc')).toBeUndefined()
  })
})

describe('parseTimeOfDay', () => {
  it('accepts common ways of typing a time', () => {
    expect(parseTimeOfDay('8:30')).toBe('08:30')
    expect(parseTimeOfDay('08:30')).toBe('08:30')
    expect(parseTimeOfDay('8.30')).toBe('08:30')
    expect(parseTimeOfDay('8h30')).toBe('08:30')
    expect(parseTimeOfDay('0830')).toBe('08:30')
    expect(parseTimeOfDay('8')).toBe('08:00')
    expect(parseTimeOfDay('9h')).toBe('09:00')
    expect(parseTimeOfDay(' 23:59 ')).toBe('23:59')
  })

  it('rejects invalid times', () => {
    expect(parseTimeOfDay('24:00')).toBeUndefined()
    expect(parseTimeOfDay('8:60')).toBeUndefined()
    expect(parseTimeOfDay('abc')).toBeUndefined()
    expect(parseTimeOfDay('8:3')).toBeUndefined()
  })
})
