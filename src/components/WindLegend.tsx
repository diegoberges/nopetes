import { useWindAlongRoute } from '../lib/useWindAlongRoute'
import { RELATIVE_WIND_HEX } from './weatherLabels'

const ITEMS = [
  { key: 'head', label: 'de cara' },
  { key: 'tail', label: 'a favor' },
  { key: 'cross-left', label: 'lateral' },
] as const

/** Legend for the wind arrows: bottom-left of the map, clear of the attribution (top-left,
 * next to the zoom, on a phone where the attribution takes several lines). Only shown when
 * the arrows are. */
export function WindLegend() {
  const points = useWindAlongRoute()
  if (points.length === 0) return null

  return (
    <div className="absolute top-3 left-14 z-[1000] sm:top-auto sm:bottom-8 sm:left-3 rounded-md border border-gray-200 bg-white/95 px-2.5 py-1.5 text-[11px] text-gray-600 shadow-sm">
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
