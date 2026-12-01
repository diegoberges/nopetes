import { useMediaQuery } from '../lib/useMediaQuery'
import { useWindAlongRoute } from '../lib/useWindAlongRoute'
import { useTrackContext } from '../state/TrackContext'
import { RELATIVE_WIND_HEX } from './weatherLabels'

const ITEMS = [
  { key: 'head', label: 'de cara' },
  { key: 'tail', label: 'a favor' },
  { key: 'cross-left', label: 'lateral' },
] as const

/** Legend for the wind arrows, bottom-left of the map just above the tile credits. Only shown
 * when the arrows are. On touch it steps aside while a tapped point's card is on the map
 * (Leaflet's cards can't be layered above it). */
export function WindLegend() {
  const points = useWindAlongRoute()
  const { state } = useTrackContext()
  const touch = useMediaQuery('(pointer: coarse)')
  const hidden = touch && state.hoverDistanceMeters !== null
  if (points.length === 0) return null

  return (
    <div
      className={`absolute bottom-8 left-3 z-[1000] transition-opacity ${hidden ? 'pointer-events-none opacity-0' : ''} rounded-md border border-gray-200 bg-white/95 px-2.5 py-1.5 text-[11px] text-gray-600 shadow-sm`}
    >
      <p className="mb-0.5 font-medium text-gray-800">Viento a tu paso</p>
      <ul className="flex gap-3">
        {ITEMS.map(({ key, label }) => (
          <li key={key} className="flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-full" style={{ background: RELATIVE_WIND_HEX[key] }} />
            {label}
          </li>
        ))}
      </ul>
    </div>
  )
}
