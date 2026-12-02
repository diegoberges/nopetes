import { intakeLabel } from '../../lib/nutrition'
import { formatClock } from '../../lib/plan'
import { useIntakes } from '../../lib/useIntakes'
import { FEED_MARKER_STYLE } from '../feedMarkers'
import { SACHET_BODY, SACHET_SEAL } from '../intakeMarks'
import type { ProfileScales } from './scales'

/** Below the zones' top strip (6px) and clear of it, so a take never sits on a zone's colour. */
const ROW_Y = 9

/** The nutrition takes along the top of the profile, in their own row under the zone strips: a
 * gel sachet (crimped top) for carbohydrate, a white pill for salt, each on a board-coloured
 * halo so it reads over any zone tint, with a hairline down to the ground. Hover names it. */
export function IntakeMarks({ scales }: Readonly<{ scales: ProfileScales }>) {
  const takes = useIntakes()
  const { color, ink } = FEED_MARKER_STYLE.food
  const y = scales.top + ROW_Y
  return (
    <g>
      {takes.map((t) => {
        const x = scales.x(t.distance)
        const withBoth = t.grams > 0 && t.salt
        return (
          <g key={t.seconds}>
            <title>{`${intakeLabel(t)} · ${formatClock(t.seconds)} · km ${(t.distance / 1000).toFixed(1)}`}</title>
            <line
              x1={x}
              x2={x}
              y1={y + 14}
              y2={scales.bottom}
              stroke={ink}
              strokeOpacity={0.35}
              strokeWidth={1}
              strokeDasharray="1 3"
              className="pointer-events-none"
            />
            {t.grams > 0 && (
              <g transform={`translate(${x - (withBoth ? 9 : 6)} ${y})`}>
                <path d={SACHET_BODY} className="stroke-board" strokeWidth={4} fill="none" />
                <path d={SACHET_SEAL} className="stroke-board" strokeWidth={4} fill="none" />
                <path d={SACHET_BODY} fill={color} stroke={ink} strokeWidth={1.4} strokeLinejoin="round" />
                <path d={SACHET_SEAL} fill={ink} stroke={ink} strokeWidth={1} strokeLinejoin="round" />
              </g>
            )}
            {t.salt && (
              <rect
                x={withBoth ? x + 3 : x - 5}
                y={y + 7}
                width={10}
                height={6}
                rx={3}
                className="fill-board stroke-gray-700"
                strokeWidth={1.4}
              />
            )}
          </g>
        )
      })}
    </g>
  )
}
