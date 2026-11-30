import { extent } from 'd3-array'
import { scaleLinear, type ScaleLinear } from 'd3-scale'
import type { TrackPoint } from '../../types/track'

export const PROFILE_MARGIN = { top: 26, right: 12, bottom: 22, left: 40 }

export type LinearScale = ScaleLinear<number, number>

/** Scales in real pixel space (the SVG is drawn 1:1 with its rendered size, so text and
 * strokes are never stretched), plus the plot area's edges for convenience. */
export interface ProfileScales {
  x: LinearScale
  y: LinearScale
  width: number
  height: number
  top: number
  bottom: number
  left: number
  right: number
}

export function buildProfileScales(
  points: TrackPoint[],
  totalDistanceMeters: number,
  width: number,
  height: number,
  /** Extra space reserved under the km axis (e.g. for the wind lane). */
  extraBottom = 0,
): ProfileScales {
  const [minEle, maxEle] = extent(points, (p) => p.ele) as [number | undefined, number | undefined]
  const lo = minEle ?? 0
  const hi = maxEle ?? 0
  // A touch of vertical padding so the line never touches the top/bottom edge, with a floor
  // so flat routes (lo === hi) still get a sane, non-zero-height domain.
  const pad = Math.max((hi - lo) * 0.1, 5)

  const left = PROFILE_MARGIN.left
  const right = Math.max(width - PROFILE_MARGIN.right, left + 1)
  const top = PROFILE_MARGIN.top
  const bottom = Math.max(height - PROFILE_MARGIN.bottom - extraBottom, top + 1)

  const x = scaleLinear()
    .domain([0, Math.max(totalDistanceMeters, 1)])
    .range([left, right])
  const y = scaleLinear()
    .domain([lo - pad, hi + pad])
    .range([bottom, top])

  return { x, y, width, height, top, bottom, left, right }
}

/** Distance (meters) under a pointer's clientX, clamped to the track. */
export function distanceAtClientX(
  svg: SVGSVGElement,
  clientX: number,
  scales: ProfileScales,
  totalDistanceMeters: number,
): number {
  const x = clientX - svg.getBoundingClientRect().left
  return Math.min(Math.max(scales.x.invert(x), 0), totalDistanceMeters)
}
