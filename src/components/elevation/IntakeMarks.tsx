import { intakeLabel } from '../../lib/nutrition'
import { formatClock } from '../../lib/plan'
import { useIntakes } from '../../lib/useIntakes'
import { FEED_MARKER_STYLE } from '../feedMarkers'
import type { ProfileScales } from './scales'

/** The nutrition takes along the top edge of the profile: a small gel sachet in the food colour
 * for carbohydrate, a small white pill for salt (beside the sachet or on its own), with a
 * hairline down to the ground, so you can see where they fall on the climbs. Hover names it. */
export function IntakeMarks({ scales }: Readonly<{ scales: ProfileScales }>) {
  const takes = useIntakes()
  const { color, ink } = FEED_MARKER_STYLE.food
  return (
    <g>
      {takes.map((t) => {
        const x = scales.x(t.distance)
        return (
          <g key={t.seconds}>
            <title>{`${intakeLabel(t)} · ${formatClock(t.seconds)} · km ${(t.distance / 1000).toFixed(1)}`}</title>
            <line
              x1={x}
              x2={x}
              y1={scales.top + 10}
              y2={scales.bottom}
              stroke={ink}
              strokeOpacity={0.35}
              strokeWidth={1}
              strokeDasharray="1 3"
              className="pointer-events-none"
            />
            {t.grams > 0 && (
              <rect
                x={x - 3}
                y={scales.top}
                width={6}
                height={9}
                fill={color}
                stroke={ink}
                strokeWidth={1.25}
              />
            )}
            {t.salt && (
              <rect
                x={t.grams > 0 ? x + 4 : x - 4}
                y={scales.top + 2}
                width={8}
                height={5}
                rx={2.5}
                className="fill-board stroke-gray-700"
                strokeWidth={1.25}
              />
            )}
          </g>
        )
      })}
    </g>
  )
}
