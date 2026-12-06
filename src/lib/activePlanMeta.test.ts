import { describe, expect, it } from 'vitest'
import { sanitizeActiveMeta } from './activePlanMeta'

const ID = '3f2b8c1e-9a4d-4e2f-8b6a-1c2d3e4f5a6b'
const TRACK = 'a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d'

describe('sanitizeActiveMeta', () => {
  it('returns a normalised copy of valid metadata', () => {
    expect(
      sanitizeActiveMeta({ id: ID.toUpperCase(), version: 3, trackId: TRACK, extra: '<script>' }),
    ).toEqual({
      id: ID,
      version: 3,
      trackId: TRACK,
    })
  })

  it('rejects non-objects', () => {
    expect(sanitizeActiveMeta(null)).toBeNull()
    expect(sanitizeActiveMeta('meta')).toBeNull()
  })

  it('rejects ids that are not UUIDs', () => {
    expect(sanitizeActiveMeta({ id: '../x', version: 1, trackId: TRACK })).toBeNull()
    expect(sanitizeActiveMeta({ id: ID, version: 1, trackId: 'track' })).toBeNull()
  })

  it('rejects versions that are not non-negative safe integers', () => {
    for (const version of [-1, 1.5, Number.NaN, Infinity, '1', undefined]) {
      expect(sanitizeActiveMeta({ id: ID, version, trackId: TRACK })).toBeNull()
    }
  })
})
