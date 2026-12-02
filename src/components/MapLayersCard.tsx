import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { useMediaQuery } from '../lib/useMediaQuery'
import { MAP_STYLES } from '../lib/mapStyles'
import { usePois, type PoisStatus } from '../lib/usePois'
import { useTrackContext } from '../state/TrackContext'
import type { MapLayerId, MapStyleId } from '../types/track'
import { segmentClass } from './fieldStyles'
import { GRADE_BANDS } from './gradeColors'
import { CloseButton } from './icons'
import { WindSwatch } from './WindLegend'

const STYLES = Object.entries(MAP_STYLES).map(([id, style]) => ({ id: id as MapStyleId, label: style.label }))

const LAYERS: { id: MapLayerId; label: string; group: string }[] = [
  { id: 'relief', label: 'Relieve', group: 'Terreno' },
  { id: 'fountains', label: 'Fuentes', group: 'Puntos' },
  { id: 'peaks', label: 'Cumbres y collados', group: 'Puntos' },
  { id: 'intakes', label: 'Geles y sal', group: 'Puntos' },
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
  const phone = useMediaQuery('(max-width: 639px)')
  // Open by default on a desk screen (and remembered there). On a phone it always starts
  // folded: there it is a sheet over the plan, opened on purpose and closed when done.
  const [open, setOpen] = useState(() => {
    if (window.matchMedia?.('(max-width: 639px)').matches) return false
    try {
      return localStorage.getItem(OPEN_KEY) !== '0'
    } catch {
      return true
    }
  })
  function setOpenRemembered(next: boolean) {
    setOpen(next)
    if (phone) return
    try {
      localStorage.setItem(OPEN_KEY, next ? '1' : '0')
    } catch {
      // Blocked storage: it just won't be remembered.
    }
  }
  const toggleOpen = () => setOpenRemembered(!open)

  // Turning into a phone (rotation, a narrowed window) folds the card: there it is a sheet
  // over the plan, opened on purpose.
  const [wasPhone, setWasPhone] = useState(phone)
  if (phone !== wasPhone) {
    setWasPhone(phone)
    if (phone) setOpen(false)
  }

  // The phone sheet closes with Escape.
  useEffect(() => {
    if (!(open && phone)) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, phone])

  const groups = [...new Set(LAYERS.map((l) => l.group))]
  // Before a route there is nothing to layer, and the import panel owns the corner.
  if (!state.track) return null

  const baseSwitch = (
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
  )

  const layerList = (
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
              className={`label-caps flex cursor-pointer items-center gap-2 py-0.5 text-[11px] pointer-coarse:min-h-11 pointer-coarse:py-1.5 ${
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
              {/* On a phone the map has no room for the wind legend: its key sits here. */}
              {phone && l.id === 'wind' && (
                <span className="ml-auto flex items-center gap-2 text-[11px] font-normal tracking-normal normal-case text-gray-600">
                  <WindSwatch kind="head" /> de cara <WindSwatch kind="tail" /> a favor{' '}
                  <WindSwatch kind="cross-left" /> lateral <WindSwatch kind="calm" /> calma
                </span>
              )}
            </label>
          ))}
          {/* The route's own colours, keyed where the terrain layers live (a phone has no room
              for the grade legend in the profile toolbar). */}
          {phone && group === 'Terreno' && (
            <p className="label-caps mt-1 flex items-center gap-2 text-[11px] text-gray-600">
              Colores de la ruta <GradeKey />
            </p>
          )}
        </fieldset>
      ))}
    </div>
  )

  return (
    <section
      aria-label="Capas del mapa"
      className="absolute top-3 right-3 z-[1000] flex max-h-[calc(100%-1.5rem)] w-56 flex-col border border-ink bg-white max-sm:w-auto"
    >
      <div
        className={`flex shrink-0 items-center justify-between pl-1 ${phone ? '' : 'border-b border-gray-200'}`}
      >
        {!phone && baseSwitch}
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
      {open && !phone && layerList}
      {/* On a phone the list opens as a sheet from the bottom, like the inspector: the map is
          too small to hold it. */}
      {open &&
        phone &&
        createPortal(
          <>
            {/* A tap outside the sheet closes it (and never lands on the plan below). */}
            <button
              type="button"
              aria-label="Cerrar capas"
              tabIndex={-1}
              onClick={() => setOpen(false)}
              className="fixed inset-0 z-[1190] bg-ink/10"
            />
            <div className="fixed inset-x-0 bottom-0 z-[1200] flex max-h-[70dvh] flex-col border-t border-ink bg-white pb-[env(safe-area-inset-bottom)]">
              <div className="flex shrink-0 items-center justify-between border-b border-ink px-4 py-2">
                <h2 className="label-caps text-sm text-ink">Capas del mapa</h2>
                <CloseButton label="Cerrar capas" onClick={toggleOpen} />
              </div>
              <div className="shrink-0 border-b border-gray-200 px-2 py-1">{baseSwitch}</div>
              {layerList}
            </div>
          </>,
          document.body,
        )}
    </section>
  )
}

/** Water and summits come from OpenStreetMap's public servers, which can take a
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

/** On a phone the profile toolbar has no room for the grade legend: its key sits here. */
function GradeKey() {
  return (
    <span className="ml-auto flex items-center gap-1.5 text-[11px] font-normal tracking-normal normal-case text-gray-600">
      bajada
      <span className="flex overflow-hidden ring-1 ring-black/5" aria-label="Pendiente">
        {GRADE_BANDS.map((band) => (
          <span
            key={band.label}
            title={band.label}
            className="h-2.5 w-3"
            style={{ background: band.color }}
          />
        ))}
      </span>
      subida
    </span>
  )
}
