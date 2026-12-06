import { findNearestIndexByDistance } from '../../lib/geo'
import type { TrackPoint } from '../../types/track'
import type { ProfileScales } from './scales'

export function HoverCrosshair({
  points,
  hoverDistanceMeters,
  scales,
}: Readonly<{
  points: TrackPoint[]
  hoverDistanceMeters: number | null
  scales: ProfileScales
}>) {
  if (hoverDistanceMeters === null || points.length === 0) return null

  const point = points[findNearestIndexByDistance(points, hoverDistanceMeters)]
  const x = scales.x(hoverDistanceMeters)

  return (
    <g className="pointer-events-none">
      <line x1={x} x2={x} y1={scales.top} y2={scales.bottom} stroke="#141414" strokeWidth={1} />
      <circle cx={x} cy={scales.y(point.ele)} r={4} fill="#141414" stroke="white" strokeWidth={1.5} />
    </g>
  )
}
