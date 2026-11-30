import type { ProfileScales } from './scales'

export function AxesGrid({ scales }: { scales: ProfileScales }) {
  const xTicks = scales.x.ticks(Math.max(2, Math.floor((scales.right - scales.left) / 80)))
  const yTicks = scales.y.ticks(Math.max(2, Math.floor((scales.bottom - scales.top) / 40)))

  return (
    <g className="pointer-events-none fill-gray-400 text-[10px] text-gray-400 dark:fill-gray-500 dark:text-gray-600">
      {yTicks.map((tick) => (
        <g key={`y-${tick}`}>
          <line
            x1={scales.left}
            x2={scales.right}
            y1={scales.y(tick)}
            y2={scales.y(tick)}
            stroke="currentColor"
            strokeOpacity={0.3}
          />
          <text x={scales.left - 6} y={scales.y(tick)} textAnchor="end" dominantBaseline="central">
            {Math.round(tick)}
          </text>
        </g>
      ))}
      {xTicks.map((tick) => (
        <text key={`x-${tick}`} x={scales.x(tick)} y={scales.bottom + 15} textAnchor="middle">
          {(tick / 1000).toFixed(tick % 1000 === 0 ? 0 : 1)} km
        </text>
      ))}
    </g>
  )
}
