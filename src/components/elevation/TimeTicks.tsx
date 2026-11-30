import { clockAt, formatHoursMinutes, tickStepMinutes } from '../../lib/timeFormat'
import type { ProfileScales } from './scales'

/** Time marks along the profile: where you'll be at each round time — the clock time when the
 * race start is set, elapsed time otherwise. Positions follow the (terrain-adjusted) plan, so
 * marks bunch up on climbs and spread out on descents. */
export function TimeTicks({
  scales,
  totalSeconds,
  distanceAt,
  raceStart,
}: Readonly<{
  scales: ProfileScales
  totalSeconds: number
  distanceAt: (seconds: number) => number | null
  raceStart: string | null
}>) {
  const step = tickStepMinutes(totalSeconds, scales.right - scales.left) * 60
  const ticks: { t: number; x: number }[] = []
  for (let t = step; t < totalSeconds - step / 4; t += step) {
    const d = distanceAt(t)
    if (d !== null) ticks.push({ t, x: scales.x(d) })
  }

  return (
    <g className="pointer-events-none text-blue-500 dark:text-blue-400">
      {ticks.map(({ t, x }) => (
        <g key={t}>
          <line
            x1={x}
            x2={x}
            y1={scales.top}
            y2={scales.bottom}
            stroke="currentColor"
            strokeOpacity={0.35}
            strokeDasharray="2 4"
          />
          <text
            x={x}
            y={scales.top - 9}
            textAnchor="middle"
            className="fill-current text-[10px] font-medium tabular-nums"
          >
            {raceStart ? clockAt(raceStart, t) : formatHoursMinutes(t)}
          </text>
        </g>
      ))}
    </g>
  )
}
