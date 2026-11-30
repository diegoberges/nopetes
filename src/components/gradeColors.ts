/** Grade bands for colouring the elevation profile: earth tones that deepen with the climb,
 * cool stone greys for descents, so the terrain reads at a glance without competing with the
 * pace (green/orange) and interaction (blue) colours drawn on top. */
export interface GradeBand {
  /** Lower bound in percent (inclusive); the first band starts at -Infinity. */
  min: number
  color: string
  /** Short legend label. */
  label: string
}

/** Grades for colouring are measured over a longer window than the pace model uses, so the
 * profile shows climbs and descents as calm blocks rather than GPS-noise stripes. */
export const GRADE_COLOR_WINDOW_METERS = 250

export const GRADE_BANDS: readonly GradeBand[] = [
  { min: -Infinity, color: '#b4c2d1', label: 'bajada fuerte' },
  { min: -5, color: '#d8e0e8', label: 'bajada' },
  { min: -2, color: '#eeebe5', label: 'llano' },
  { min: 3, color: '#e8d6b3', label: '3–6 %' },
  { min: 6, color: '#d6ac74', label: '6–10 %' },
  { min: 10, color: '#b27a4a', label: '10–15 %' },
  { min: 15, color: '#7d4a2a', label: '+15 %' },
]

/** Index into GRADE_BANDS for a grade in percent. */
export function gradeBandIndex(gradePercent: number): number {
  let index = 0
  for (let i = 1; i < GRADE_BANDS.length; i++) {
    if (gradePercent >= GRADE_BANDS[i].min) index = i
  }
  return index
}
