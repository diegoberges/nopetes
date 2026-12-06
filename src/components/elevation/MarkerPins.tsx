import { useTrackContext } from '../../state/TrackContext'
import type { FeedMarker } from '../../types/track'
import { FEED_ICON_PATH, FEED_MARKER_STYLE } from '../feedMarkers'
import { startHorizontalDrag } from './drag'
import type { ProfileScales } from './scales'

export function MarkerPins({ scales }: Readonly<{ scales: ProfileScales }>) {
  const { state, dispatch } = useTrackContext()
  const total = state.track?.totalDistanceMeters ?? 0
  const selectedId = state.ui.selection?.kind === 'marker' ? state.ui.selection.id : null

  function select(marker: FeedMarker) {
    dispatch({ type: 'SELECT', selection: { kind: 'marker', id: marker.id } })
  }

  function startDrag(marker: FeedMarker, e: React.PointerEvent<SVGElement>) {
    // With a mouse it opens at once; on touch, on click (after the finger lifts), so the tap
    // doesn't land on the sheet that opens under it.
    if (e.pointerType === 'mouse') select(marker)
    dispatch({ type: 'CHECKPOINT' })
    startHorizontalDrag(e, (x) => {
      const distance = Math.min(Math.max(scales.x.invert(x), 0), total)
      dispatch({ type: 'UPDATE_MARKER', id: marker.id, patch: { distanceMeters: distance }, gesture: true })
    })
  }

  // Pins hang from the bottom of the plot so they don't collide with the zone pace labels.
  const pinY = scales.bottom - 12

  return (
    <g>
      {state.markers.map((marker) => {
        const x = scales.x(marker.distanceMeters)
        const style = FEED_MARKER_STYLE[marker.type]
        const selected = marker.id === selectedId
        const iconSize = selected ? 13 : 11
        return (
          <g
            key={marker.id}
            className="cursor-grab"
            onPointerDown={(e) => startDrag(marker, e)}
            onClick={() => select(marker)}
          >
            <title>{marker.label || style.label}</title>
            <line
              x1={x}
              x2={x}
              y1={scales.top}
              y2={pinY}
              stroke={style.color}
              strokeWidth={1}
              strokeDasharray="3 3"
              // Only the pin opens or drags the feed; a tap on its line reads the point.
              className="pointer-events-none"
            />
            <circle
              cx={x}
              cy={pinY}
              r={selected ? 11 : 9}
              fill={style.color}
              stroke="white"
              strokeWidth={selected ? 2.5 : 1.5}
            />
            <path
              d={FEED_ICON_PATH[marker.type]}
              fill="white"
              transform={`translate(${x - iconSize / 2} ${pinY - iconSize / 2}) scale(${iconSize / 16})`}
              className="pointer-events-none"
            />
          </g>
        )
      })}
    </g>
  )
}
