import { useWindAlongRoute } from '../lib/useWindAlongRoute'
import { useTrackContext } from '../state/TrackContext'
import { RELATIVE_WIND_HEX } from './weatherLabels'

const ITEMS = [
  { key: 'head', label: 'de cara' },
  { key: 'tail', label: 'a favor' },
  { key: 'cross-left', label: 'lateral' },
] as const

/** Legend for the wind arrows, bottom-left of the map just above the tile credits. Only shown
 * when the arrows are. */
export function WindLegend() {
  const points = useWindAlongRoute()
  const { state } = useTrackContext()
  // It steps aside while a point's card or the inspector is on the map: they carry the very
  // conditions it explains, and Leaflet's cards can't be layered above it.
  const hidden = state.hoverDistanceMeters !== null || state.ui.selection !== null
  if (points.length === 0 || !state.settings.mapLayers.wind) return null

  return (
    <div
      className={`absolute bottom-8 left-3 z-[1000] transition-opacity ${hidden ? 'pointer-events-none opacity-0' : ''} border border-ink bg-white px-2.5 py-1.5 text-[11px] text-gray-600`}
    >
      <p className="label-caps mb-0.5 text-[11px] text-ink">Viento a tu paso</p>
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
