import type { PaceZone } from '../../types/track'
import { MIN_LABEL_WIDTH } from './zoneLabels'
import { PACE_COMPARISON_COLORS, comparePace, formatPaceUnit } from '../../lib/pace'
import { MIN_ZONE_LENGTH_METERS } from '../../lib/zones'
import { useTrackContext } from '../../state/TrackContext'
import { startHorizontalDrag } from './drag'
import type { ProfileScales } from './scales'

const HANDLE_HIT_WIDTH = 10
/** Visible grip on each edge, shown on the selected zone and on hover, so it's clear the
 * edges can be dragged. */
const GRIP = { width: 6, height: 22 }
const ZONE_STRIP_HEIGHT = 6
/** The strip and pace label as one tap target on touch. */
const STRIP_HIT_HEIGHT = 24

export function ZoneBands({ scales }: Readonly<{ scales: ProfileScales }>) {
  const { state } = useTrackContext()
  const total = state.track?.totalDistanceMeters ?? 0
  const sortedZones = state.zones.toSorted((a, b) => a.startDistanceMeters - b.startDistanceMeters)
  const selectedId = state.ui.selection?.kind === 'zone' ? state.ui.selection.id : null

  // With a tool armed the profile under the zones takes the pointer, so a feed can go inside one.
  return (
    <g className={state.ui.tool ? 'pointer-events-none' : undefined}>
      {sortedZones.map((zone, index) => (
        <ZoneBand
          key={zone.id}
          zone={zone}
          lowerBound={sortedZones[index - 1]?.endDistanceMeters ?? 0}
          upperBound={sortedZones[index + 1]?.startDistanceMeters ?? total}
          selected={zone.id === selectedId}
          scales={scales}
        />
      ))}
    </g>
  )
}

function ZoneBand({
  zone,
  lowerBound,
  upperBound,
  selected,
  scales,
}: Readonly<{
  zone: PaceZone
  lowerBound: number
  upperBound: number
  selected: boolean
  scales: ProfileScales
}>) {
  const { state, dispatch } = useTrackContext()
  const colors = PACE_COMPARISON_COLORS[comparePace(zone.paceSecPerKm, state.settings.globalPaceSecPerKm)]

  const x1 = scales.x(zone.startDistanceMeters)
  const x2 = scales.x(zone.endDistanceMeters)
  const width = Math.max(x2 - x1, 0)
  const height = scales.bottom - scales.top

  function select() {
    dispatch({ type: 'SELECT', selection: { kind: 'zone', id: zone.id } })
  }

  /** On touch, a tap on the zone also reads out the point under the finger. */
  function readPointAt(e: React.PointerEvent<SVGElement>) {
    const svg = e.currentTarget.ownerSVGElement
    if (!svg) return
    const distance = scales.x.invert(e.clientX - svg.getBoundingClientRect().left)
    dispatch({ type: 'SET_HOVER_DISTANCE', distanceMeters: Math.max(0, distance) })
  }

  function dragEdge(edge: 'start' | 'end', e: React.PointerEvent<SVGElement>) {
    if (e.pointerType === 'mouse') select()
    dispatch({ type: 'CHECKPOINT' })
    startHorizontalDrag(e, (x) => {
      const distance = scales.x.invert(x)
      if (edge === 'start') {
        const start = Math.min(
          Math.max(distance, lowerBound),
          zone.endDistanceMeters - MIN_ZONE_LENGTH_METERS,
        )
        dispatch({ type: 'UPDATE_ZONE', id: zone.id, patch: { startDistanceMeters: start }, gesture: true })
      } else {
        const end = Math.max(
          Math.min(distance, upperBound),
          zone.startDistanceMeters + MIN_ZONE_LENGTH_METERS,
        )
        dispatch({ type: 'UPDATE_ZONE', id: zone.id, patch: { endDistanceMeters: end }, gesture: true })
      }
    })
  }

  return (
    <g className="group">
      <rect
        x={x1}
        y={scales.top}
        width={width}
        height={height}
        fill={colors.border}
        fillOpacity={selected ? 0.12 : 0.05}
        stroke={colors.border}
        strokeWidth={selected ? 2.5 : 1.5}
        strokeOpacity={selected ? 1 : 0.9}
        className="cursor-pointer"
        onPointerDown={(e) => {
          e.stopPropagation()
          if (e.pointerType === 'mouse') select()
          else readPointAt(e)
        }}
        // A mouse click on the band opens the zone. On touch a tap inside it only reads the point
        // (zones can span half a race); the zone opens from its top strip or label instead.
        onClick={(e) => {
          if ((e.nativeEvent as PointerEvent).pointerType === 'mouse') select()
        }}
      />
      {/* A solid strip along the top marks the zone without tinting the terrain under it. */}
      <rect
        x={x1}
        y={scales.top}
        width={width}
        height={ZONE_STRIP_HEIGHT}
        fill={colors.border}
        className="pointer-events-none"
      />
      {/* Touch target for the strip and its label: opens the zone, on click so the tap never
          lands in the sheet that opens under the finger. */}
      <rect
        x={x1}
        y={scales.top}
        width={width}
        height={STRIP_HIT_HEIGHT}
        fill="transparent"
        className="cursor-pointer"
        onPointerDown={(e) => {
          e.stopPropagation()
          if (e.pointerType === 'mouse') select()
        }}
        onClick={select}
      />
      {/* Pace label inside the band's top (the margin above is for the time marks). */}
      {width >= MIN_LABEL_WIDTH && (
        <text
          x={x1 + width / 2}
          y={scales.top + ZONE_STRIP_HEIGHT + 11}
          textAnchor="middle"
          className="pointer-events-none text-[10px] font-semibold tabular-nums"
          fill={colors.text}
          stroke="white"
          strokeWidth={3}
          strokeLinejoin="round"
          paintOrder="stroke"
        >
          {formatPaceUnit(zone.paceSecPerKm)}
        </text>
      )}
      {(['start', 'end'] as const).map((edge) => {
        const x = edge === 'start' ? x1 : x2
        const midY = scales.top + height / 2
        return (
          <g
            key={edge}
            className="cursor-ew-resize"
            onPointerDown={(e) => dragEdge(edge, e)}
            onClick={select}
          >
            <rect
              x={x - HANDLE_HIT_WIDTH / 2}
              y={scales.top}
              width={HANDLE_HIT_WIDTH}
              height={height}
              fill="transparent"
            />
            <rect
              x={x - GRIP.width / 2}
              y={midY - GRIP.height / 2}
              width={GRIP.width}
              height={GRIP.height}
              rx={3}
              fill="white"
              stroke={colors.border}
              strokeWidth={1.25}
              className={`pointer-events-none transition-opacity ${
                selected ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
              }`}
            />
          </g>
        )
      })}
    </g>
  )
}
