import { describe, expect, it } from 'vitest'
import { gramsPerIntake, intakeLabel, intakesAlong, parseCarbsPerHour } from './nutrition'

// A steady 10 km/h: 1000 m every 6 minutes.
const distanceAt = (s: number) => (s / 360) * 1000

describe('nutrition', () => {
  it('splits the hourly carbs over the takes', () => {
    expect(gramsPerIntake({ carbsPerHour: 60, everyMin: 30 })).toBe(30)
    expect(gramsPerIntake({ carbsPerHour: 75, everyMin: 60 })).toBe(75)
    expect(gramsPerIntake({ carbsPerHour: null, everyMin: 30 })).toBe(0)
  })

  it('places a take every interval along the plan, none in the last 10 minutes', () => {
    const takes = intakesAlong({ carbsPerHour: 60, everyMin: 30, saltEveryHour: false }, 2 * 3600, distanceAt)
    expect(takes.map((t) => t.seconds)).toEqual([1800, 3600, 5400])
    expect(takes.map((t) => Math.round(t.distance))).toEqual([5000, 10000, 15000])
    expect(takes.every((t) => t.grams === 30)).toBe(true)
    // 1:35 race: the take at 1:30 would be 5 minutes from the line.
    expect(
      intakesAlong({ carbsPerHour: 60, everyMin: 30, saltEveryHour: false }, 95 * 60, distanceAt),
    ).toHaveLength(2)
  })

  it('needs a strategy and a timed plan', () => {
    expect(
      intakesAlong({ carbsPerHour: null, everyMin: 30, saltEveryHour: false }, 7200, distanceAt),
    ).toEqual([])
    expect(intakesAlong({ carbsPerHour: 60, everyMin: 30, saltEveryHour: false }, null, distanceAt)).toEqual(
      [],
    )
  })

  it('reads the amount however it is typed', () => {
    expect(parseCarbsPerHour('60')).toBe(60)
    expect(parseCarbsPerHour(' 75 g ')).toBe(75)
    expect(parseCarbsPerHour('90g/h')).toBe(90)
    expect(parseCarbsPerHour('')).toBeNull()
    expect(parseCarbsPerHour('abc')).toBeUndefined()
    expect(parseCarbsPerHour('0')).toBeUndefined()
    expect(parseCarbsPerHour('500')).toBeUndefined()
    expect(parseCarbsPerHour('60  g/h')).toBe(60)
    expect(parseCarbsPerHour('g')).toBeNull()
    expect(parseCarbsPerHour('60 kg')).toBeUndefined()
    expect(parseCarbsPerHour('1234')).toBeUndefined()
  })

  it('adds a salt tablet every hour, with the take that falls then or on its own', () => {
    const both = intakesAlong({ carbsPerHour: 60, everyMin: 30, saltEveryHour: true }, 2 * 3600, distanceAt)
    expect(both.map((t) => [t.seconds, t.grams, t.salt])).toEqual([
      [1800, 30, false],
      [3600, 30, true],
      [5400, 30, false],
    ])
    expect(intakeLabel(both[1])).toBe('Toma 2 · 30 g de hidratos + sal')
    const saltOnly = intakesAlong(
      { carbsPerHour: null, everyMin: 30, saltEveryHour: true },
      3 * 3600,
      distanceAt,
    )
    expect(saltOnly.map((t) => [t.seconds, t.grams, t.salt])).toEqual([
      [3600, 0, true],
      [7200, 0, true],
    ])
    expect(intakeLabel(saltOnly[0])).toBe('Pastilla de sal')
  })
})
