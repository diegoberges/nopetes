import type { ProfileScales } from './scales'
import { formatDecimal } from '../../lib/pace'

/** `flat`: the route has no altitude, so there is no altitude axis to read. */
export function AxesGrid({ scales, flat = false }: Readonly<{ scales: ProfileScales; flat?: boolean }>) {
  const xTicks = scales.x.ticks(Math.max(2, Math.floor((scales.right - scales.left) / 80)))
  const yTicks = scales.y.ticks(Math.max(2, Math.floor((scales.bottom - scales.top) / 40)))

  return (
    <g className="pointer-events-none fill-gray-500 text-[10px] text-gray-500">
      {(flat ? [] : yTicks).map((tick) => (
        <g key={`y-${tick}`}>
          <line
            x1={scales.left}
            x2={scales.right}
            y1={scales.y(tick)}
            y2={scales.y(tick)}
            stroke="currentColor"
            strokeOpacity={0.18}
          />
          <text x={scales.left - 6} y={scales.y(tick)} textAnchor="end" dominantBaseline="central">
            {Math.round(tick)}
          </text>
        </g>
      ))}
      {xTicks.map((tick) => (
        <text key={`x-${tick}`} x={scales.x(tick)} y={scales.bottom + 15} textAnchor="middle">
          {formatDecimal(tick / 1000, tick % 1000 === 0 ? 0 : 1)} km
        </text>
      ))}
    </g>
  )
}
