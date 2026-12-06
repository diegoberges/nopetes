import { describe, expect, it } from 'vitest'
import { MAP_STYLES, RELIEF_OVERLAY, mapStyleOf } from './mapStyles'

describe('mapStyles', () => {
  it('returns the saved style, falling back to the road map for unknown ids', () => {
    expect(mapStyleOf('trail')).toBe(MAP_STYLES.trail)
    expect(mapStyleOf('road')).toBe(MAP_STYLES.road)
    expect(mapStyleOf('ign')).toBe(MAP_STYLES.road)
  })

  it('gives the trail map a raster fallback and the road map a vector style with raster fallback', () => {
    expect(MAP_STYLES.trail.fallback?.url).toContain('opentopomap')
    expect(MAP_STYLES.road.vectorStyle).toContain('openfreemap')
    expect(MAP_STYLES.road.fallback?.url).toContain('openstreetmap')
    expect(RELIEF_OVERLAY.opacity).toBeGreaterThan(0)
  })
})
