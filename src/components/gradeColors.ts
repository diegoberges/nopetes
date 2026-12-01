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
  { min: -Infinity, color: '#93a9c2', label: '< −5 %' },
  { min: -5, color: '#c3d1e0', label: '−5 a −2 %' },
  { min: -2, color: '#efebe4', label: 'llano' },
  { min: 3, color: '#e8d6b3', label: '3–6 %' },
  { min: 6, color: '#d6ac74', label: '6–10 %' },
  { min: 10, color: '#b27a4a', label: '10–15 %' },
  { min: 15, color: '#7d4a2a', label: '> 15 %' },
]

/** Index into GRADE_BANDS for a grade in percent. */
export function gradeBandIndex(gradePercent: number): number {
  let index = 0
  for (let i = 1; i < GRADE_BANDS.length; i++) {
    if (gradePercent >= GRADE_BANDS[i].min) index = i
  }
  return index
}

export interface GradeRun {
  /** First and last point index of the run (they share the boundary point with neighbours). */
  start: number
  end: number
  band: number
}

/** Splits the profile into runs of one grade band, then folds every run shorter than
 * `minMeters` into the neighbour whose band is closest (shortest runs first), so short GPS
 * wiggles don't stripe the profile like a barcode while each block keeps a colour that
 * represents it. */
export function gradeRuns(
  distances: readonly number[],
  grades: readonly number[],
  minMeters: number,
): GradeRun[] {
  if (distances.length < 2) return []
  const runs: GradeRun[] = []
  for (let i = 1; i < distances.length; i++) {
    const band = gradeBandIndex(grades[i] ?? 0)
    const last = runs.at(-1)
    if (last && last.band === band) last.end = i
    else runs.push({ start: i - 1, end: i, band })
  }

  const length = (r: GradeRun) => distances[r.end] - distances[r.start]
  while (runs.length > 1) {
    let shortest = -1
    for (let i = 0; i < runs.length; i++) {
      if (length(runs[i]) < minMeters && (shortest < 0 || length(runs[i]) < length(runs[shortest]))) {
        shortest = i
      }
    }
    if (shortest < 0) break
    const run = runs[shortest]
    const prev = runs[shortest - 1]
    const next = runs[shortest + 1]
    const intoPrev =
      prev !== undefined &&
      (next === undefined || Math.abs(prev.band - run.band) <= Math.abs(next.band - run.band))
    if (intoPrev) prev.end = run.end
    else next.start = run.start
    runs.splice(shortest, 1)
    // Neighbours that now share a band become one run.
    const at = intoPrev ? shortest - 1 : shortest
    const left = runs[at - 1]
    const right = runs[at + 1]
    if (right && right.band === runs[at].band) {
      runs[at].end = right.end
      runs.splice(at + 1, 1)
    }
    if (left && left.band === runs[at].band) {
      left.end = runs[at].end
      runs.splice(at, 1)
    }
  }
  return runs
}
