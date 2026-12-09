// @vitest-environment jsdom
import { describe, expect, it } from 'vitest'
import { EXAMPLE_BOUNDS, EXAMPLE_TRACE } from './exampleTrace'

describe('EXAMPLE_TRACE', () => {
  it('is a closed loop in La Pedriza, framed whole by EXAMPLE_BOUNDS', () => {
    expect(EXAMPLE_TRACE.length).toBeGreaterThan(100)
    expect(EXAMPLE_TRACE[0]).toEqual(EXAMPLE_TRACE.at(-1))
    for (const [lat, lon] of EXAMPLE_TRACE) expect(EXAMPLE_BOUNDS.contains([lat, lon])).toBe(true)
    const center = EXAMPLE_BOUNDS.getCenter()
    expect(center.lat).toBeCloseTo(40.76, 1)
    expect(center.lng).toBeCloseTo(-3.88, 1)
  })
})
