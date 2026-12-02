import type { PaceZone } from '../../types/track'
import type { ProfileScales } from './scales'

/** A zone narrower than this on screen shows no pace label. */
export const MIN_LABEL_WIDTH = 34

/** Where the zones' pace labels sit (x centres), so other marks on the profile's top row can
 * step around them. */
export function zoneLabelCenters(zones: PaceZone[], scales: ProfileScales): number[] {
  return zones
    .map((z) => ({ x1: scales.x(z.startDistanceMeters), x2: scales.x(z.endDistanceMeters) }))
    .filter(({ x1, x2 }) => x2 - x1 >= MIN_LABEL_WIDTH)
    .map(({ x1, x2 }) => (x1 + x2) / 2)
}
