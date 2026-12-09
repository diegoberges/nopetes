import { intakeLabel } from '../../lib/nutrition'
import { formatClock } from '../../lib/plan'
import { useIntakes } from '../../lib/useIntakes'
import { useTrackContext } from '../../state/TrackContext'
import { FEED_MARKER_STYLE } from '../feedMarkers'
import { SACHET_BODY, SACHET_SEAL } from '../intakeMarks'
import type { ProfileScales } from './scales'
import { zoneLabelCenters } from './zoneLabels'
import { formatKmShort } from '../../lib/pace'

/** Just under the zones' top strip (6px). */
const ROW_Y = 9
/** Half the width a zone's pace label ("7:00") takes, plus a little air. */
const LABEL_HALF_WIDTH = 20
/** A take near a pace label drops below it (the label line ends about 20px under the top). */
const UNDER_LABEL_Y = 23

/** The nutrition takes along the top of the profile: a gel sachet (crimped seal) for
 * carbohydrate with the salt pill under it, on a board halo so they read over any zone tint.
 * No line down to the ground: takes fall on the clock's half hours, where the time ticks already
 * draw one. A take that would sit on a zone's pace label steps below it. Hover names it. */
export function IntakeMarks({ scales }: Readonly<{ scales: ProfileScales }>) {
  const takes = useIntakes()
  const { state } = useTrackContext()
  const labels = zoneLabelCenters(state.zones, scales)
  const { color, ink } = FEED_MARKER_STYLE.food
  return (
    <g>
      {takes.map((t) => {
        const x = scales.x(t.distance)
        const onLabel = labels.some((lx) => Math.abs(lx - x) < LABEL_HALF_WIDTH)
        const y = scales.top + (onLabel ? UNDER_LABEL_Y : ROW_Y)
        return (
          <g key={t.seconds}>
            <title>{`${intakeLabel(t)} · ${formatClock(t.seconds)} · km ${formatKmShort(t.distance)}`}</title>
            {t.grams > 0 && (
              <g transform={`translate(${x - 6} ${y})`}>
                <path d={SACHET_BODY} className="stroke-board" strokeWidth={4} fill="none" />
                <path d={SACHET_SEAL} className="stroke-board" strokeWidth={4} fill="none" />
                <path d={SACHET_BODY} fill={color} stroke={ink} strokeWidth={1.4} strokeLinejoin="round" />
                <path d={SACHET_SEAL} fill={ink} stroke={ink} strokeWidth={1} strokeLinejoin="round" />
              </g>
            )}
            {t.salt && (
              <rect
                x={x - 5}
                y={t.grams > 0 ? y + 16 : y + 7}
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
