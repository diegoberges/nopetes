import type { WindPoint } from '../../lib/useWindAlongRoute'
import { windHex } from '../weatherLabels'
import type { ProfileScales } from './scales'
import { t } from '../../i18n'

export const WIND_LANE_HEIGHT = 22
const BAR_HEIGHT = 14
/** A segment this wide carries its speed beside the arrow; narrower ones keep the arrow only. */
const MIN_SPEED_WIDTH = 30

/** Strip under the km axis: how the wind hits the runner along the route, in the same
 * language as the map's wind discs: each sample's segment filled with its wind colour (orange
 * de cara, green a favor, slate lateral) under a white direction arrow, with its speed in white
 * figures where the segment has room (a breeze and a gale look different); the unit sits once,
 * under the lane's label. */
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
  const segments = points.map((p, i) => {
    // Each sample covers half the way to its neighbours.
    const from = i === 0 ? 0 : (points[i - 1].distance + p.distance) / 2
    const to = i === points.length - 1 ? total : (p.distance + points[i + 1].distance) / 2
    const x1 = scales.x(from)
    const x2 = scales.x(to)
    return { p, x1, x2, cx: scales.x(p.distance), withSpeed: x2 - x1 >= MIN_SPEED_WIDTH }
  })

  const anySpeed = segments.some((s) => s.withSpeed)

  return (
    <g className="pointer-events-none">
      <text
        x={scales.left - 6}
        y={y + BAR_HEIGHT / 2}
        textAnchor="end"
        dominantBaseline="central"
        className="fill-gray-500 text-[10px]"
      >
        {/* The figures in the segments are km/h; the unit sits once, under the label. */}
        <tspan x={scales.left - 6} dy={anySpeed ? '-0.45em' : '0'}>
          {t('viento')}
        </tspan>
        {/* The unit only where figures are shown (a narrow lane keeps the arrows only). */}
        {anySpeed && (
          <tspan x={scales.left - 6} dy="1.05em" className="text-[10px]">
            km/h
          </tspan>
        )}
      </text>
      {segments.map(({ p, x1, x2, cx, withSpeed }) => {
        const color = windHex(p.relative, p.windSpeed)
        return (
          <g key={p.distance}>
            <rect
              x={x1}
              y={y}
              width={Math.max(x2 - x1, 0.5)}
              height={BAR_HEIGHT}
              fill={color}
              stroke="#fff"
              strokeWidth={0.75}
            />
            {x2 - x1 >= 12 && (
              <path
                d="M0 -5 L3.5 3 L0 1.2 L-3.5 3 Z"
                transform={`translate(${withSpeed ? cx - 9 : cx} ${y + BAR_HEIGHT / 2}) rotate(${(p.windFrom + 180) % 360})`}
                fill="#fff"
              />
            )}
            {withSpeed && (
              <text
                x={cx - 3}
                y={y + BAR_HEIGHT / 2}
                dominantBaseline="central"
                fill="#fff"
                className="font-mono text-[11px] font-bold"
              >
                {Math.round(p.windSpeed)}
              </text>
            )}
          </g>
        )
      })}
    </g>
  )
}
