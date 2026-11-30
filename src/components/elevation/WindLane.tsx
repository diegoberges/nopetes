import type { WindPoint } from '../../lib/useWindAlongRoute'
import { RELATIVE_WIND_HEX } from '../weatherLabels'
import type { ProfileScales } from './scales'

export const WIND_LANE_HEIGHT = 20
const BAR_HEIGHT = 12

/** Strip under the km axis: how the wind hits the runner along the route (orange = head,
 * green = tail, slate = cross), one segment per weather sample, with its direction arrow. */
export function WindLane({
  points,
  scales,
  total,
}: Readonly<{
  points: WindPoint[]
  scales: ProfileScales
  total: number
}>) {
  if (points.length === 0) return null
  const y = scales.bottom + 24

  return (
    <g className="pointer-events-none">
      <text
        x={scales.left - 6}
        y={y + BAR_HEIGHT / 2}
        textAnchor="end"
        dominantBaseline="central"
        className="fill-gray-400 text-[10px] dark:fill-gray-500"
      >
        viento
      </text>
      {points.map((p, i) => {
        // Each sample covers half the way to its neighbours.
        const from = i === 0 ? 0 : (points[i - 1].distance + p.distance) / 2
        const to = i === points.length - 1 ? total : (p.distance + points[i + 1].distance) / 2
        const x1 = scales.x(from)
        const x2 = scales.x(to)
        const color = RELATIVE_WIND_HEX[p.relative ?? 'unknown']
        const cx = scales.x(p.distance)
        return (
          <g key={p.distance}>
            <rect
              x={x1}
              y={y}
              width={Math.max(x2 - x1, 0.5)}
              height={BAR_HEIGHT}
              fill={color}
              fillOpacity={0.35}
            />
            {x2 - x1 >= 12 && (
              <path
                d="M0 -5 L3.5 3 L0 1.2 L-3.5 3 Z"
                transform={`translate(${cx} ${y + BAR_HEIGHT / 2}) rotate(${(p.windFrom + 180) % 360})`}
                fill={color}
              />
            )}
          </g>
        )
      })}
    </g>
  )
}
