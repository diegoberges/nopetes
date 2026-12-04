import { t } from '../i18n'

/** Grade bands in the altimeter convention every race profile uses: climbs go yellow, orange,
 * red, dark red and black as they steepen; descents are blues; the flat is a light grey. The
 * same colours draw the route on the map, so each climb can be found on the course. */
export interface GradeBand {
  /** Lower bound in percent (inclusive); the first band starts at -Infinity. */
  min: number
  color: string
  /** Colour for the route on the map, where a pale band would vanish into the tiles. */
  mapColor: string
  /** Short legend label. */
  label: string
}

/** Grades for colouring are measured over a longer window than the pace model uses, so the
 * profile shows climbs and descents as calm blocks rather than GPS-noise stripes. */
export const GRADE_COLOR_WINDOW_METERS = 250

export const GRADE_BANDS: readonly GradeBand[] = [
  { min: -Infinity, color: '#4f86c6', mapColor: '#2f6db3', label: '< −8 %' },
  { min: -8, color: '#a8c8ea', mapColor: '#6fa3dc', label: t('−8 a −3 %') },
  { min: -3, color: '#e6e4df', mapColor: '#64748b', label: t('llano') },
  { min: 3, color: '#f4d03f', mapColor: '#e9bd16', label: '3–6 %' },
  { min: 6, color: '#f39c34', mapColor: '#ef8a17', label: '6–9 %' },
  { min: 9, color: '#e0442c', mapColor: '#e0442c', label: '9–12 %' },
  { min: 12, color: '#9e1c1c', mapColor: '#9e1c1c', label: '12–15 %' },
  { min: 15, color: '#1c1917', mapColor: '#1c1917', label: '> 15 %' },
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
