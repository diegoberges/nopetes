import type { PaceZone } from '../types/track'

export const MIN_ZONE_LENGTH_METERS = 20
/** Length of a zone created by a simple click (no real drag) on the timeline. */
export const DEFAULT_ZONE_LENGTH_METERS = 1000
/** Drags shorter than this are treated as a click. */
const CLICK_DRAG_THRESHOLD_METERS = 50

/** The free stretch of track (not covered by any zone) that contains `distance`, or null
 * if `distance` falls inside an existing zone. */
export function freeGapAt(
  zones: PaceZone[],
  distance: number,
  totalDistanceMeters: number,
): { start: number; end: number } | null {
  let start = 0
  let end = totalDistanceMeters
  for (const z of zones) {
    if (distance >= z.startDistanceMeters && distance < z.endDistanceMeters) return null
    if (z.endDistanceMeters <= distance) start = Math.max(start, z.endDistanceMeters)
    if (z.startDistanceMeters > distance) end = Math.min(end, z.startDistanceMeters)
  }
  return { start, end }
}

/** Turns a drag on the timeline (from `anchor` to `current`) into the range of a new zone,
 * clamped to the free gap where the drag started so zones never overlap. A click (tiny
 * drag) creates a default-length zone starting at the click. Null when there's no room. */
export function zoneRangeFromDrag(
  zones: PaceZone[],
  anchor: number,
  current: number,
  totalDistanceMeters: number,
): { start: number; end: number } | null {
  const gap = freeGapAt(zones, anchor, totalDistanceMeters)
  if (!gap || gap.end - gap.start < MIN_ZONE_LENGTH_METERS) return null

  const clamp = (d: number) => Math.min(Math.max(d, gap.start), gap.end)
  let start = clamp(Math.min(anchor, current))
  let end = clamp(Math.max(anchor, current))

  if (Math.abs(current - anchor) < CLICK_DRAG_THRESHOLD_METERS) {
    start = clamp(anchor)
    end = Math.min(start + DEFAULT_ZONE_LENGTH_METERS, gap.end)
    if (end - start < MIN_ZONE_LENGTH_METERS) start = Math.max(gap.start, end - DEFAULT_ZONE_LENGTH_METERS)
  }

  if (end - start < MIN_ZONE_LENGTH_METERS) return null
  return { start, end }
}
