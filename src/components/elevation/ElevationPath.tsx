import { useMemo } from 'react'
import type { TrackPoint } from '../../types/track'
import type { ProfileScales } from './scales'

export function ElevationPath({ points, scales }: { points: TrackPoint[]; scales: ProfileScales }) {
  const { linePath, areaPath } = useMemo(() => {
    if (points.length === 0) return { linePath: '', areaPath: '' }

    const coords = points.map((p) => `${scales.x(p.distance).toFixed(1)},${scales.y(p.ele).toFixed(1)}`)
    const firstX = scales.x(points[0].distance).toFixed(1)
    const lastX = scales.x(points[points.length - 1].distance).toFixed(1)

    return {
      linePath: `M${coords.join('L')}`,
      areaPath: `M${firstX},${scales.bottom}L${coords.join('L')}L${lastX},${scales.bottom}Z`,
    }
  }, [points, scales])

  return (
    <g className="pointer-events-none text-gray-500 dark:text-gray-400">
      <path d={areaPath} fill="currentColor" fillOpacity={0.12} />
      <path d={linePath} fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinejoin="round" />
    </g>
  )
}
