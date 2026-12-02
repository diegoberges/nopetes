import { FEED_MARKER_STYLE } from './feedMarkers'

/** A gel sachet on a 12×16 grid: a body with a crimped (zigzag) top seal, so a take never reads
 * as a zone's square. Food colour with its dark ink edge. */
export const SACHET_BODY = 'M2 5.5H10V14.5H2Z'
export const SACHET_SEAL = 'M2 5.5V2.5L3.6 4L5.2 2.5L6.8 4L8.4 2.5L10 4V5.5Z'

/** The sachet as an inline icon (plan sheet, sizes by its class). */
export function SachetIcon({ className = '' }: Readonly<{ className?: string }>) {
  const { color, ink } = FEED_MARKER_STYLE.food
  return (
    <svg viewBox="0 0 12 16" className={className} aria-hidden="true">
      <path d={SACHET_BODY} fill={color} stroke={ink} strokeWidth={1.4} strokeLinejoin="round" />
      <path d={SACHET_SEAL} fill={ink} stroke={ink} strokeWidth={1} strokeLinejoin="round" />
    </svg>
  )
}

/** A salt tablet: a small white pill with an ink edge. */
export function SaltIcon({ className = '' }: Readonly<{ className?: string }>) {
  return (
    <svg viewBox="0 0 14 8" className={className} aria-hidden="true">
      <rect
        x={1}
        y={1}
        width={12}
        height={6}
        rx={3}
        className="fill-board stroke-gray-700"
        strokeWidth={1.4}
      />
    </svg>
  )
}
