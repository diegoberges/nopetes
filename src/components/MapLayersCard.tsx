import { useState } from 'react'
import { MAP_STYLES } from '../lib/mapStyles'
import { usePois, type PoisStatus } from '../lib/usePois'
import { useTrackContext } from '../state/TrackContext'
import type { MapLayerId, MapStyleId } from '../types/track'
import { segmentClass } from './fieldStyles'

const STYLES = Object.entries(MAP_STYLES).map(([id, style]) => ({ id: id as MapStyleId, label: style.label }))

const LAYERS: { id: MapLayerId; label: string; group: string }[] = [
  { id: 'relief', label: 'Relieve', group: 'Terreno' },
  { id: 'fountains', label: 'Fuentes', group: 'Puntos' },
  { id: 'peaks', label: 'Cumbres y collados', group: 'Puntos' },
  { id: 'shelters', label: 'Refugios', group: 'Puntos' },
  { id: 'wind', label: 'Viento', group: 'Tiempo a tu paso' },
  { id: 'weather', label: 'Temperatura y humedad', group: 'Tiempo a tu paso' },
]

const OPEN_KEY = 'run-planification:layers-open'

/** The map's own settings, top-right: the base map (Asfalto | Trail) always in view, and the
 * layers (relief, points of interest, weather at your passage) in a laminated card that folds
 * away. Open or folded is remembered per browser. */
export function MapLayersCard() {
  const { state, dispatch } = useTrackContext()
  const layers = state.settings.mapLayers
  const pois = usePois()
  // Open by default on a desk screen, folded on a phone where the map is small.
  const [open, setOpen] = useState(() => {
    const phone = window.matchMedia?.('(max-width: 639px)').matches ?? false
    try {
      const saved = localStorage.getItem(OPEN_KEY)
      return saved === null ? !phone : saved === '1'
    } catch {
      return !phone
    }
  })
  function toggleOpen() {
    setOpen(!open)
    try {
      localStorage.setItem(OPEN_KEY, open ? '0' : '1')
    } catch {
      // Blocked storage: it just won't be remembered.
    }
  }

  const groups = [...new Set(LAYERS.map((l) => l.group))]
  // Before a route there is nothing to layer, and the import panel owns the corner.
  if (!state.track) return null

  return (
    <section
      aria-label="Capas del mapa"
      className="absolute top-3 right-3 z-[1000] flex max-h-[calc(100%-1.5rem)] w-56 flex-col border border-ink bg-white max-sm:w-auto"
    >
      <div className="flex shrink-0 items-center justify-between border-b border-gray-200 pl-1">
        <div className="flex" role="group" aria-label="Mapa base">
          {STYLES.map((s) => {
            const active = state.settings.mapStyle === s.id
            return (
              <button
                key={s.id}
                type="button"
                aria-pressed={active}
                onClick={() => dispatch({ type: 'SET_MAP_STYLE', mapStyleId: s.id })}
                className={segmentClass(active)}
              >
                {s.label}
              </button>
            )
          })}
        </div>
        <button
          type="button"
          aria-expanded={open}
          aria-controls="map-layers"
          onClick={toggleOpen}
          className="label-caps flex items-center gap-1 px-2.5 py-1.5 text-[11px] text-gray-600 hover:text-ink focus-visible:outline-2 focus-visible:outline-ink"
        >
          Capas
          <svg viewBox="0 0 16 16" aria-hidden="true" className={`h-3 w-3 ${open ? 'rotate-180' : ''}`}>
            <path
              d="M4 6l4 4 4-4"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.75}
              strokeLinecap="square"
            />
          </svg>
        </button>
      </div>
      {open && (
        <div id="map-layers" className="min-h-0 space-y-3 overflow-y-auto px-3 py-3">
          {groups.map((group) => (
            <fieldset key={group}>
              <legend className="label-caps mb-1 flex w-full items-baseline justify-between gap-2 text-[11px] text-gray-600">
                {group}
                {group === 'Puntos' && <PoisStatusNote status={pois.status} onRetry={pois.retry} />}
              </legend>
              {LAYERS.filter((l) => l.group === group).map((l) => (
                <label
                  key={l.id}
                  className={`label-caps flex cursor-pointer items-center gap-2 py-0.5 text-[11px] pointer-coarse:py-1.5 ${
                    layers[l.id] ? 'text-ink' : 'text-gray-500'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={layers[l.id]}
                    onChange={(e) => dispatch({ type: 'SET_MAP_LAYER', layer: l.id, on: e.target.checked })}
                    className="h-3.5 w-3.5 rounded-none border-ink accent-ink"
                  />
                  {l.label}
                </label>
              ))}
            </fieldset>
          ))}
        </div>
      )}
    </section>
  )
}

/** Water, summits and shelters come from OpenStreetMap's public servers, which can take a
 * while or be full: the card says so instead of leaving the map silently empty. */
function PoisStatusNote({ status, onRetry }: Readonly<{ status: PoisStatus; onRetry: () => void }>) {
  if (status === 'loading') return <span className="normal-case tracking-normal">buscando…</span>
  if (status === 'error') {
    return (
      <button
        type="button"
        onClick={onRetry}
        className="normal-case tracking-normal text-tape underline underline-offset-2"
      >
        sin conexión · reintentar
      </button>
    )
  }
  return null
}
