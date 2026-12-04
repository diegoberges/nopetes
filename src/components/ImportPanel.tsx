import { useMediaQuery } from '../lib/useMediaQuery'
import { Spinner } from 'flowbite-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { trackFromGpxFile } from '../lib/gpxFile'
import { formatDistance, formatElevation } from '../lib/pace'
import { formatClock } from '../lib/plan'
import {
  fetchStravaRoutes,
  importStravaRouteAsTrack,
  paceFromEstimate,
  type StravaRouteSummary,
} from '../lib/strava'
import { usePlans } from '../state/PlansContext'
import { useStrava } from '../state/StravaContext'
import { useTrackContext } from '../state/TrackContext'
import { StravaConnectButton } from './StravaAccount'
import { CloseButton } from './icons'
import { fieldClass, segmentClass } from './fieldStyles'
import { ToolButton } from './ui'
import { rich, t } from '../i18n'

/** Floating import panel over the map (not a modal: nothing behind it is blocked or dimmed).
 * Opens from the route's name in the top bar (dropping down under it, top-left) or, before any
 * route, from "Importar ruta" (top-right); also after the Strava OAuth redirect. */
type Source = 'strava' | 'gpx'

/** Strava | Archivo GPX, in the app's own segmented style. Opens on Strava when connected
 * (your planned routes are what you race), and on the file otherwise, the path that needs no
 * account. */
function SourceTabs() {
  const { status } = useStrava()
  const [picked, setPicked] = useState<Source | null>(null)
  const source: Source = picked ?? (status === 'connected' ? 'strava' : 'gpx')
  const options: { id: Source; label: string }[] = [
    { id: 'gpx', label: t('Archivo GPX') },
    { id: 'strava', label: t('Rutas de Strava') },
  ]

  function onKeyDown(e: React.KeyboardEvent<HTMLDivElement>) {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
    e.preventDefault()
    const next = source === 'gpx' ? 'strava' : 'gpx'
    setPicked(next)
    document.getElementById(`import-tab-${next}`)?.focus()
  }

  return (
    <div className="mt-3">
      <div
        role="tablist"
        aria-label={t('Origen de la ruta')}
        onKeyDown={onKeyDown}
        className="flex w-fit border-b border-gray-200"
      >
        {options.map((o) => {
          const active = o.id === source
          return (
            <button
              key={o.id}
              id={`import-tab-${o.id}`}
              type="button"
              role="tab"
              aria-selected={active}
              aria-controls="import-tab-panel"
              tabIndex={active ? 0 : -1}
              onClick={() => setPicked(o.id)}
              className={segmentClass(active)}
            >
              {o.label}
            </button>
          )
        })}
      </div>
      <div id="import-tab-panel" role="tabpanel" aria-labelledby={`import-tab-${source}`} className="mt-3">
        {source === 'gpx' ? <GpxUploadTab /> : <StravaRoutesTab />}
      </div>
    </div>
  )
}

export function ImportPanel() {
  const { state, dispatch } = useTrackContext()
  const { activePlanId } = usePlans()
  // On a phone the map is too short for a panel, so it docks to the bottom of the screen as a
  // sheet (outside the map's stacking context, over the band).
  const docked = useMediaQuery('(max-width: 639px)')
  const sheetRef = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = sheetRef.current
    if (!dialog) return
    if (state.ui.importPanelOpen && docked) {
      if (!dialog.open) dialog.showModal()
    } else if (dialog.open) {
      dialog.close()
    }
  }, [state.ui.importPanelOpen, docked])

  // Opening the panel moves focus into it (its first source tab), so the keyboard follows.
  useEffect(() => {
    if (!state.ui.importPanelOpen) return
    const frame = requestAnimationFrame(() =>
      document
        .querySelector<HTMLElement>('#import-tab-gpx[tabindex="0"], #import-tab-strava[tabindex="0"]')
        ?.focus(),
    )
    return () => cancelAnimationFrame(frame)
  }, [state.ui.importPanelOpen, docked])
  if (!state.ui.importPanelOpen) return null

  const close = () => dispatch({ type: 'SET_IMPORT_PANEL_OPEN', open: false })

  const content = (
    <>
      <div className="flex shrink-0 items-center justify-between border-b border-ink px-4 py-2.5">
        <h2 id="import-panel-title" className="label-caps text-sm text-ink">
          {state.track ? t('Cambiar ruta') : t('Importar ruta')}
        </h2>
        <CloseButton label={t('Cerrar')} onClick={close} />
      </div>
      <div className="min-h-0 overflow-y-auto px-4 pb-3">
        {state.track && activePlanId && (
          <p className="mt-2.5 border-l-2 border-ink pl-2.5 text-xs text-ink">
            {t('Al cambiar la ruta se creará un borrador independiente; tu plan guardado no se modificará.')}
          </p>
        )}
        {state.track && (state.zones.length > 0 || state.markers.length > 0) && (
          <p className="mt-2.5 text-xs text-gray-600">
            {t(
              'Tus zonas y avituallamientos se mantienen en la nueva ruta (los que queden más allá de la meta se quitan). Puedes deshacerlo.',
            )}
          </p>
        )}
        <SourceTabs />
      </div>
      {state.track && (
        <div className="flex shrink-0 items-center justify-between gap-3 border-t border-gray-100 px-4 py-2.5">
          <p className="text-xs text-gray-600">{t('¿Empezar de cero? Quita la ruta y su plan.')}</p>
          <button
            type="button"
            // The panel stays open to load the next route.
            onClick={() => dispatch({ type: 'CLEAR_TRACK' })}
            className="label-caps shrink-0 px-2 py-1 text-[11px] text-tape hover:underline focus-visible:outline-2 focus-visible:outline-ink pointer-coarse:px-3 pointer-coarse:py-2"
          >
            {t('Quitar ruta')}
          </button>
        </div>
      )}
    </>
  )

  if (docked) {
    return (
      <dialog
        ref={sheetRef}
        aria-labelledby="import-panel-title"
        {...({ closedby: 'any' } as Record<string, string>)}
        onClose={close}
        onClick={(e) => {
          // Fallback light-dismiss for browsers without closedby (Safari).
          if ('closedBy' in HTMLDialogElement.prototype) return
          const dialog = e.currentTarget
          if (e.target !== dialog) return
          const rect = dialog.getBoundingClientRect()
          const inside =
            rect.top <= e.clientY &&
            e.clientY <= rect.top + rect.height &&
            rect.left <= e.clientX &&
            e.clientX <= rect.left + rect.width
          if (!inside) dialog.close()
        }}
        className="fixed inset-x-0 top-auto bottom-0 m-0 max-h-[80dvh] w-full max-w-none flex-col border-0 border-t border-ink bg-white p-0 pb-[env(safe-area-inset-bottom)] backdrop:bg-ink/10 open:flex"
      >
        {content}
      </dialog>
    )
  }

  // Never taller than the map (which shrinks on the Plan tab): the body scrolls instead.
  return (
    <section
      role="dialog"
      aria-labelledby="import-panel-title"
      className={`absolute top-3 ${state.track ? 'left-3' : 'right-3'} z-[1100] flex max-h-[calc(100%-1.5rem)] w-[min(26rem,calc(100%-1.5rem))] flex-col border border-ink bg-white`}
    >
      {content}
    </section>
  )
}

function GpxUploadTab() {
  const { dispatch } = useTrackContext()
  const [error, setError] = useState<string | null>(null)

  async function handleFile(file: File) {
    setError(null)
    try {
      dispatch({ type: 'LOAD_TRACK', track: await trackFromGpxFile(file) })
    } catch (err) {
      setError(err instanceof Error ? err.message : t('No se pudo leer el archivo GPX.'))
    }
  }

  return (
    <div className="space-y-2">
      {/* The whole box is the file picker; a file can also be dropped anywhere on the page. */}
      <label className="flex cursor-pointer flex-col items-center gap-1 border-[1.5px] border-dashed border-ink px-4 py-5 text-center hover:border-ink hover:bg-gray-100 focus-within:border-ink focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ink">
        <span className="label-caps text-sm text-ink">{t('Elige un archivo .gpx')}</span>
        <span className="text-xs text-gray-600">{t('o suéltalo en cualquier parte de la página')}</span>
        <input
          type="file"
          accept=".gpx,application/gpx+xml"
          className="sr-only"
          onChange={(e) => {
            const file = e.target.files?.[0]
            if (file) void handleFile(file)
            e.target.value = ''
          }}
        />
      </label>
      <p className="text-xs text-pretty text-gray-500">
        {t('Lo exportas desde tu reloj, Garmin Connect, Strava o la web de la carrera.')}
      </p>
      {error && (
        <p role="alert" className="text-xs text-tape">
          {error}
        </p>
      )}
    </div>
  )
}

/** Wraps a Strava tab: shows the connect prompt when disconnected, the list otherwise. */
function StravaGate({ children }: { children: ReactNode }) {
  const { status, oauthError } = useStrava()
  if (status === 'loading') return <Spinner size="sm" className="my-3" />
  if (status === 'disconnected') {
    return (
      <div className="space-y-3 py-1">
        <p className="text-xs text-gray-600">
          {t('Conecta tu cuenta de Strava para importar las rutas que has creado allí.')}
        </p>
        {oauthError && <p className="text-xs text-tape">{oauthError}</p>}
        <StravaConnectButton />
      </div>
    )
  }
  return <>{children}</>
}

function StravaRoutesTab() {
  return (
    <StravaGate>
      <StravaRouteList />
    </StravaGate>
  )
}

function routeDetail(route: StravaRouteSummary): string {
  return [
    route.kind === 'run' ? t('carrera') : route.kind === 'ride' ? t('bici') : null,
    formatDistance(route.distanceMeters),
    `↑${formatElevation(route.elevationGainMeters)}`,
    route.estimatedSeconds ? t('est. {time}', { time: formatClock(route.estimatedSeconds) }) : null,
    route.private ? t('privada') : null,
  ]
    .filter(Boolean)
    .join(' · ')
}

/** The athlete's Strava routes. Importing one also seeds the target pace from Strava's
 * estimated time when no pace has been set yet (an existing pace is never overwritten). */
function StravaRouteList() {
  const { state, dispatch } = useTrackContext()
  const { markDisconnected, athlete, connect } = useStrava()
  const [query, setQuery] = useState('')
  const [routes, setRoutes] = useState<StravaRouteSummary[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [importingId, setImportingId] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    fetchStravaRoutes()
      .then((result) => {
        if (cancelled) return
        if (result === null) markDisconnected()
        else setRoutes(result)
      })
      .catch((err: unknown) => {
        if (!cancelled)
          setError(err instanceof Error ? err.message : t('Error al cargar tus rutas de Strava.'))
      })
    return () => {
      cancelled = true
    }
  }, [markDisconnected])

  async function handleImport(route: StravaRouteSummary) {
    setError(null)
    setImportingId(route.id)
    try {
      const track = await importStravaRouteAsTrack(route)
      dispatch({ type: 'LOAD_TRACK', track })
      const pace = paceFromEstimate(route.estimatedSeconds, track.totalDistanceMeters)
      if (pace !== null && state.settings.globalPaceSecPerKm === null) {
        dispatch({ type: 'SET_GLOBAL_PACE', paceSecPerKm: pace })
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : t('No se pudo importar la ruta.'))
    } finally {
      setImportingId(null)
    }
  }

  if (error && !routes) return <p className="py-1 text-xs text-tape">{error}</p>
  if (!routes) return <Spinner size="sm" className="my-3" />
  if (routes.length === 0) {
    return (
      <p className="py-1 text-xs text-gray-500">
        {rich('No tienes rutas en Strava. <a>Crea una en Strava</a> y vuelve a abrir este panel.', {
          a: (chunk) => (
            <a
              href="https://www.strava.com/routes/new"
              target="_blank"
              rel="noreferrer"
              className="font-medium text-ink hover:underline"
            >
              {chunk}
            </a>
          ),
        })}
      </p>
    )
  }

  const needle = normalize(query)
  const shown = needle ? routes.filter((r) => normalize(r.name).includes(needle)) : routes

  return (
    <div className="space-y-2">
      {error && <p className="text-xs text-tape">{error}</p>}
      {routes.length > SEARCH_FROM && (
        // Stays at the top while the list scrolls under it.
        <div className="sticky top-0 z-10 -mx-1 bg-white px-1 py-1">
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('Buscar entre tus {n} rutas', { n: routes.length })}
            aria-label={t('Buscar ruta de Strava')}
            className={fieldClass('text')}
          />
        </div>
      )}
      {shown.length === 0 && <p className="py-1 text-xs text-gray-600">{t('Ninguna ruta se llama así.')}</p>}
      <ul className="-mx-1 divide-y divide-gray-100">
        {shown.map((route) => (
          <li key={route.id} className="flex items-center justify-between gap-3 px-1 py-2">
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-gray-800">{route.name}</p>
              <p className="text-xs text-gray-500">{routeDetail(route)}</p>
            </div>
            <ToolButton disabled={importingId !== null} onClick={() => void handleImport(route)}>
              {importingId === route.id ? t('Importando…') : t('Importar')}
            </ToolButton>
          </li>
        ))}
      </ul>
      {state.settings.globalPaceSecPerKm === null && (
        <p className="text-[11px] text-gray-500">
          {t('«est.» es la estimación de Strava. Al importar, se usará como ritmo objetivo inicial.')}
        </p>
      )}
      {athlete?.privateRoutes === false && (
        <div className="border-y border-ink py-2 text-xs text-ink">
          <p>
            {rich(
              '<b>Faltan tus rutas privadas:</b> al conectar no se dio permiso para verlas. Vuelve a conectar y deja marcada la casilla de datos privados.',
              { b: (chunk) => <span className="label-caps text-tape">{chunk}</span> },
            )}
          </p>
          <button type="button" onClick={connect} className="mt-1 font-medium underline underline-offset-2">
            {t('Volver a conectar con Strava')}
          </button>
        </div>
      )}
      <p className="text-[11px] leading-relaxed text-gray-500">
        {t(
          'Strava solo comparte las rutas que has creado tú. Una ruta de otra persona guardada con estrella no aparece aquí: en Strava, cópiala a tus rutas o expórtala como GPX y súbela en «Archivo GPX».',
        )}
      </p>
    </div>
  )
}

/** Search ignores case and accents ("maraton" finds "Maratón"). */
function normalize(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
}

/** The search box appears once the list is long enough to need it. */
const SEARCH_FROM = 8
