import type { PoiKind } from '../lib/pois'
import type { MapLayers } from '../types/track'

/** POI marks on the same 16px grid as the feed icons, but drawn as outlines so they read as
 * "on the map", not "in the plan": a hollow drop for water, a triangle for a summit, a dip
 * between two slopes for a pass, a hut for a shelter. */
export const POI_PATH: Record<PoiKind, string> = {
  water: 'M8 2.2C6.8 3.8 4 7.3 4 9.9a4 4 0 0 0 8 0C12 7.3 9.2 3.8 8 2.2Z',
  peak: 'M8 3.2 13.6 12.8H2.4Z',
  pass: 'M1.8 5.2c2 0 2.8 1.6 3.6 3.4.7 1.5 1.3 2.6 2.6 2.6s1.9-1.1 2.6-2.6c.8-1.8 1.6-3.4 3.6-3.4',
  // A hut: a pitched roof over a square, the door left open.
  shelter: 'M2.5 13.5V7.4L8 2.6l5.5 4.8v6.1H9.6V10H6.4v3.5Z',
}

export const POI_INK: Record<PoiKind, string> = {
  water: '#0369a1',
  peak: '#141414',
  pass: '#141414',
  shelter: '#7a3e12',
}

/** The mark as an SVG string for Leaflet's HTML markers. */
export function poiSvg(kind: PoiKind, size: number): string {
  const ink = POI_INK[kind]
  const paint =
    kind === 'pass'
      ? `fill="none" stroke="${ink}" stroke-width="1.75" stroke-linecap="round"`
      : `fill="${kind === 'peak' || kind === 'shelter' ? ink : '#fff'}" stroke="${ink}" stroke-width="1.5" stroke-linejoin="round"`
  return `<svg viewBox="0 0 16 16" width="${size}" height="${size}" aria-hidden="true"><path d="${POI_PATH[kind]}" ${paint}/></svg>`
}

/** Whether a kind of point is switched on in the map's layers card. */
export function poiLayerOn(kind: PoiKind, layers: MapLayers): boolean {
  if (kind === 'water') return layers.fountains
  if (kind === 'shelter') return layers.shelters
  return layers.peaks
}
