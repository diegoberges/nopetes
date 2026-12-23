import { describe, expect, it } from 'vitest'
import {
  comparePace,
  formatDecimal,
  formatDistance,
  formatDuration,
  formatElevation,
  formatKm,
  formatKmShort,
  formatPaceUnit,
  formatPace,
  parseDuration,
  parseKm,
  parsePace,
  paceInputMessage,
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
    expect(parsePace('5,7x')).toBeNull()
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

  it('turns down paces nobody races at, and says the range', () => {
    expect(parsePaceInput('0:05')).toBeUndefined()
    expect(parsePaceInput('31')).toBeUndefined()
    expect(parsePaceInput('2:00')).toBe(120)
    expect(parsePaceInput('30')).toBe(1800)
    expect(paceInputMessage('0:05')).toBe('Escribe un ritmo entre 2:00 y 30:00 por km')
    expect(paceInputMessage('nope')).toBe('Escribe min:seg por km, como 5:30 o 5,30')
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
    expect(formatDistance(1234)).toBe('1,2 km')
    expect(formatDistance(0)).toBe('0,0 km')
  })

  it('formatElevation', () => {
    expect(formatElevation(123.4)).toBe('123 m')
  })

  it('formatKm', () => {
    expect(formatKm(3)).toBe('3,00')
  })

  it('formats Spanish decimals, short km and pace with its unit', () => {
    expect(formatDecimal(21.834, 1)).toBe('21,8')
    expect(formatDecimal(5, 0)).toBe('5')
    expect(formatKmShort(8340)).toBe('8,3')
    expect(formatPaceUnit(690)).toBe('11:30/km')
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

describe('parseDuration', () => {
  it('reads h:mm:ss and 3h30 forms', () => {
    expect(parseDuration('1:45:30', 21097)).toBe(6330)
    expect(parseDuration('3h30', 42195)).toBe(12600)
    expect(parseDuration('3h', 42195)).toBe(10800)
    expect(parseDuration(' 4h 05m ', 42195)).toBe(14700)
  })

  it('reads a:bb by what makes sense for the distance', () => {
    expect(parseDuration('1:45', 21097)).toBe(6300) // half: 1 h 45 min
    expect(parseDuration('45:30', 10000)).toBe(2730) // 10K: 45 min 30 s
    expect(parseDuration('12:30', 100000)).toBe(45000) // ultra: 12 h 30 min
    expect(parseDuration('18:20', 5000)).toBe(1100) // 5K: 18 min 20 s
  })

  it('rejects anything else', () => {
    expect(parseDuration('abc', 10000)).toBeUndefined()
    expect(parseDuration('1:75', 10000)).toBeUndefined()
    expect(parseDuration('', 10000)).toBeUndefined()
  })
})

describe('forgiving input', () => {
  it('reads a pace however a runner types it', () => {
    expect(parsePace('5:30')).toBe(330)
    expect(parsePace('5.30')).toBe(330)
    expect(parsePace('5,30')).toBe(330)
    expect(parsePace("5'30")).toBe(330)
    expect(parsePace('6,3')).toBe(390)
    expect(parsePace('5')).toBe(300)
    expect(parsePace('5:75')).toBeNull()
    expect(parsePace('abc')).toBeNull()
  })

  it('reads a bare number as minutes, or hours when only that makes sense', () => {
    expect(parseDuration('99', 21097)).toBe(99 * 60)
    expect(parseDuration('45', 10000)).toBe(45 * 60)
    expect(parseDuration('3', 42195)).toBe(3 * 3600)
    expect(parseDuration('1,45', 21097)).toBe(6300)
  })
})
