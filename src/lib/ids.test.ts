import { describe, expect, it } from 'vitest'
import { canonicalUuid, isUuid } from './ids'

describe('isUuid', () => {
  it('accepts canonical UUIDs in any case', () => {
    expect(isUuid('3f2b8c1e-9a4d-4e2f-8b6a-1c2d3e4f5a6b')).toBe(true)
    expect(isUuid('3F2B8C1E-9A4D-4E2F-8B6A-1C2D3E4F5A6B')).toBe(true)
  })

  it('rejects anything that is not a UUID', () => {
    for (const value of [
      '',
      'abc',
      '../me',
      '3f2b8c1e-9a4d-4e2f-8b6a-1c2d3e4f5a6b/duplicate',
      '3f2b8c1e9a4d4e2f8b6a1c2d3e4f5a6b',
      123,
      null,
      undefined,
    ]) {
      expect(isUuid(value)).toBe(false)
    }
  })
})

describe('canonicalUuid', () => {
  it('returns the lowercase canonical form', () => {
    expect(canonicalUuid('3F2B8C1E-9A4D-4E2F-8B6A-1C2D3E4F5A6B')).toBe('3f2b8c1e-9a4d-4e2f-8b6a-1c2d3e4f5a6b')
  })

  it('returns null for non-UUIDs', () => {
    expect(canonicalUuid('nope')).toBeNull()
    expect(canonicalUuid(42)).toBeNull()
  })
})
