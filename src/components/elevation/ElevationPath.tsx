import { useMemo } from 'react'
import type { TrackPoint } from '../../types/track'
import { GRADE_BANDS, gradeBandIndex } from '../gradeColors'
import type { ProfileScales } from './scales'

interface GradeRun {
  /** Index of the run's first point: stable, unique key. */
  start: number
  color: string
  path: string
}

/** The terrain: area under the profile coloured by grade (consecutive segments in the same band
 * are merged into one shape), with the elevation line drawn on top. */
export function ElevationPath({
  points,
  grades,
  scales,
}: Readonly<{ points: TrackPoint[]; grades: number[]; scales: ProfileScales }>) {
  const { linePath, runs } = useMemo(() => {
    if (points.length < 2) return { linePath: '', runs: [] as GradeRun[] }

    const xs = points.map((p) => scales.x(p.distance).toFixed(1))
    const ys = points.map((p) => scales.y(p.ele).toFixed(1))
    const bottom = scales.bottom.toFixed(1)

    const runs: GradeRun[] = []
    let start = 0
    let band = gradeBandIndex(grades[1] ?? 0)
    for (let i = 2; i <= points.length; i++) {
      const next = i < points.length ? gradeBandIndex(grades[i] ?? 0) : -1
      if (next === band) continue
      // Segments start..i-1 share `band`: outline them along the curve, close on the baseline.
      let d = `M${xs[start]},${bottom}`
      for (let k = start; k < i; k++) d += `L${xs[k]},${ys[k]}`
      d += `L${xs[i - 1]},${bottom}Z`
      runs.push({ start, color: GRADE_BANDS[band].color, path: d })
      start = i - 1
      band = next
    }

    return { linePath: `M${xs.map((x, i) => `${x},${ys[i]}`).join('L')}`, runs }
  }, [points, grades, scales])

  return (
    <g className="pointer-events-none">
      {runs.map((run) => (
        <path key={run.start} d={run.path} fill={run.color} />
      ))}
      <path d={linePath} fill="none" stroke="#475569" strokeWidth={1.5} strokeLinejoin="round" />
    </g>
  )
}
