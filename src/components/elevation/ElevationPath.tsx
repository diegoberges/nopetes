import { useMemo } from 'react'
import type { TrackPoint } from '../../types/track'
import { GRADE_BANDS, gradeRuns } from '../gradeColors'
import type { ProfileScales } from './scales'

/** Grade blocks are at least 200 m and at least 12 px wide on screen, so each reads as
 * terrain rather than a stripe, at any width. */
const MIN_RUN_METERS = 200
const MIN_RUN_PX = 12

interface GradeRun {
  /** Index of the run's first point: stable, unique key. */
  start: number
  /** Distance range of the run, meters, to find the one under the cursor. */
  from: number
  to: number
  color: string
  path: string
}

/** The terrain: area under the profile coloured by grade in calm blocks (short wiggles fold into
 * their neighbour), with the elevation line drawn on top. */
export function ElevationPath({
  points,
  grades,
  scales,
  restOpacity = 1,
  hoverDistance = null,
}: Readonly<{
  points: TrackPoint[]
  grades: number[]
  scales: ProfileScales
  /** Opacity of the grade colours at rest. On screen they're softened so the plan drawn on top
   * (pace zones) leads; the block under the cursor shows at full strength. Print keeps 1. */
  restOpacity?: number
  hoverDistance?: number | null
}>) {
  const { linePath, runs } = useMemo(() => {
    if (points.length < 2) return { linePath: '', runs: [] as GradeRun[] }

    const xs = points.map((p) => scales.x(p.distance).toFixed(1))
    const ys = points.map((p) => scales.y(p.ele).toFixed(1))
    const bottom = scales.bottom.toFixed(1)

    const total = points.at(-1)!.distance
    const plotWidth = Math.max(scales.right - scales.left, 1)
    const minMeters = Math.max(MIN_RUN_METERS, (total * MIN_RUN_PX) / plotWidth)
    const runs: GradeRun[] = gradeRuns(
      points.map((p) => p.distance),
      grades,
      minMeters,
    ).map(({ start, end, band }) => {
      // Outline the run along the curve and close it on the baseline.
      let d = `M${xs[start]},${bottom}`
      for (let k = start; k <= end; k++) d += `L${xs[k]},${ys[k]}`
      d += `L${xs[end]},${bottom}Z`
      return {
        start,
        from: points[start].distance,
        to: points[end].distance,
        color: GRADE_BANDS[band].color,
        path: d,
      }
    })

    const vertices = xs.map((x, i) => `${x},${ys[i]}`)
    return { linePath: `M${vertices.join('L')}`, runs }
  }, [points, grades, scales])

  return (
    <g className="pointer-events-none">
      {runs.map((run) => {
        const hovered = hoverDistance !== null && hoverDistance >= run.from && hoverDistance <= run.to
        return <path key={run.start} d={run.path} fill={run.color} fillOpacity={hovered ? 1 : restOpacity} />
      })}
      <path d={linePath} fill="none" stroke="#323230" strokeWidth={1.5} strokeLinejoin="round" />
    </g>
  )
}
