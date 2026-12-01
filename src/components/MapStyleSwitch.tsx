import { useTrackContext } from '../state/TrackContext'
import { MAP_STYLES } from '../lib/mapStyles'
import type { MapStyleId } from '../types/track'

const STYLES = Object.entries(MAP_STYLES).map(([id, style]) => ({ id: id as MapStyleId, label: style.label }))

/** Asfalto | Trail, top-right over the map. Popups pan the map to stay clear of it. */
export function MapStyleSwitch() {
  const { state, dispatch } = useTrackContext()

  return (
    <div className="absolute top-3 right-3 z-[1000] flex rounded-md border border-gray-200 bg-white p-0.5 shadow-sm">
      {STYLES.map((style) => {
        const active = state.settings.mapStyle === style.id
        return (
          <button
            key={style.id}
            type="button"
            aria-pressed={active}
            className={`rounded px-2.5 py-1 text-xs font-medium focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-blue-600 pointer-coarse:px-3 pointer-coarse:py-2 ${
              active ? 'bg-gray-900 text-white' : 'text-gray-600 hover:text-gray-900'
            }`}
            onClick={() => dispatch({ type: 'SET_MAP_STYLE', mapStyleId: style.id })}
          >
            {style.label}
          </button>
        )
      })}
    </div>
  )
}
