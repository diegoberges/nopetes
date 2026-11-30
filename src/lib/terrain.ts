import type { TrackPoint } from '../types/track'

/** How much slower (>1) or faster (<1) than on the flat you run at a given grade, in percent.
 * A quadratic fit in the spirit of grade-adjusted pace (GAP) curves: roughly ×1.44 at +10 %,
 * fastest around −10 % (×0.86) and back to ~flat effort near −20 %, where steep descents
 * cost again. Grades are clamped to ±35 % to keep GPS spikes from exploding. */
export function gradeFactor(gradePercent: number): number {
  const g = Math.max(-35, Math.min(35, gradePercent))
  return Math.max(0.8, 1 + 0.029 * g + 0.0015 * g * g)
}

/** Cumulative terrain "effort distance" along a track: ∫ gradeFactor(grade) dx. On the flat
 * it equals the real distance; climbs make it grow faster, descents slower. Time within a
 * stretch run at a given average pace is then spread proportionally to effort distance. */
export interface EffortProfile {
  distances: number[]
  /** Cumulative effort distance at each track point. */
  effort: number[]
  /** gradeFactor on the segment ending at each point (index 0 repeats index 1). */
  factor: number[]
}

/** Grade (percent) of the segment ending at each point, measured over a window around it (not
 * point to point) so smoothing noise doesn't turn into wild grades. Index 0 repeats index 1. */
export function segmentGrades(points: TrackPoint[], gradeWindowMeters = 100): number[] {
  const n = points.length
  const grades: number[] = new Array(n).fill(0)
  if (n < 2) return grades

  const half = gradeWindowMeters / 2
  let lo = 0
  let hi = 0
  for (let i = 1; i < n; i++) {
    const mid = (points[i - 1].distance + points[i].distance) / 2
    while (lo < n - 1 && points[lo + 1].distance <= mid - half) lo++
    if (hi < i) hi = i
    while (hi < n - 1 && points[hi].distance < mid + half) hi++
    const run = points[hi].distance - points[lo].distance
    grades[i] = run > 0 ? ((points[hi].ele - points[lo].ele) / run) * 100 : 0
  }
  grades[0] = grades[1]
  return grades
}

export function buildEffortProfile(points: TrackPoint[], gradeWindowMeters = 100): EffortProfile {
  const n = points.length
  const distances = points.map((p) => p.distance)
  const effort: number[] = new Array(n).fill(0)
  const factor: number[] = new Array(n).fill(1)
  if (n < 2) return { distances, effort, factor }

  const grades = segmentGrades(points, gradeWindowMeters)
  for (let i = 1; i < n; i++) {
    factor[i] = gradeFactor(grades[i])
    effort[i] = effort[i - 1] + (distances[i] - distances[i - 1]) * factor[i]
  }
  factor[0] = factor[1]
  return { distances, effort, factor }
}

function indexAtOrBefore(distances: number[], d: number): number {
  let lo = 0
  let hi = distances.length - 1
  if (d <= distances[0]) return 0
  if (d >= distances[hi]) return hi
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1
    if (distances[mid] <= d) lo = mid
    else hi = mid
  }
  return lo
}

/** Effort distance at an arbitrary distance (linear within a segment, clamped to the track). */
export function effortAt(profile: EffortProfile, d: number): number {
  const { distances, effort, factor } = profile
  if (distances.length === 0) return d
  const i = indexAtOrBefore(distances, d)
  if (i === distances.length - 1) return effort[i] + Math.max(0, d - distances[i]) * factor[i]
  return effort[i] + (Math.max(d, distances[0]) - distances[i]) * factor[i + 1]
}

/** Terrain factor (gradeFactor) at a distance. */
export function factorAt(profile: EffortProfile, d: number): number {
  const { distances, factor } = profile
  if (distances.length === 0) return 1
  const i = indexAtOrBefore(distances, d)
  return factor[Math.min(i + 1, factor.length - 1)]
}
