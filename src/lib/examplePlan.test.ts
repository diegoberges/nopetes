// @vitest-environment jsdom
import { describe, expect, it } from 'vitest'
import { initialAppState } from '../state/trackReducer'
import { EXAMPLE_RESULT, EXAMPLE_ROUTE, examplePlan, nextSunday } from './examplePlan'
import { elapsedSecondsAt, formatClock } from './plan'
import { buildEffortProfile } from './terrain'
import gpx from '../../public/examples/pedriza.gpx?raw'

describe('nextSunday', () => {
  it('gives the coming Sunday, a week on when today is Sunday', () => {
    expect(nextSunday(new Date(2026, 11, 9))).toBe('2026-12-13') // Wednesday
    expect(nextSunday(new Date(2026, 11, 13))).toBe('2026-12-20') // Sunday
  })
})

describe('examplePlan', () => {
  const plan = examplePlan(gpx, initialAppState.settings, new Date(2026, 11, 9))

  it('reads the bundled route with the figures the welcome card shows', () => {
    expect(plan.track.totalDistanceMeters / 1000).toBeCloseTo(EXAMPLE_ROUTE.distanceKm, 1)
    expect(Math.round(plan.track.totalElevationGainMeters)).toBe(EXAMPLE_ROUTE.gainMeters)
  })

  it('comes filled in: pace, start, a zone and feeds inside the course', () => {
    expect(plan.settings).toMatchObject({
      globalPaceSecPerKm: 510,
      raceDate: '2026-12-13',
      raceTime: '08:30',
    })
    expect(plan.zones).toHaveLength(1)
    expect(plan.markers.map((m) => m.type)).toEqual(['drink', 'food', 'drink'])
    for (const m of plan.markers) expect(m.distanceMeters).toBeLessThan(plan.track.totalDistanceMeters)
  })

  it('finishes in the time the welcome card shows', () => {
    const effort = buildEffortProfile(plan.track.points)
    const finish = elapsedSecondsAt(
      plan.track.totalDistanceMeters,
      plan.zones,
      plan.settings.globalPaceSecPerKm,
      effort,
    )
    expect(finish).not.toBeNull()
    expect(formatClock(finish!)).toBe(EXAMPLE_RESULT.finish)
  })
})
