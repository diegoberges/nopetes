import { FileInput, Spinner, TabItem, Tabs } from 'flowbite-react'
import { useEffect, useState, type ReactNode } from 'react'
import { buildTrackPoints, totalElevationGain } from '../lib/geo'
import { parseGpx, parseGpxName } from '../lib/gpx'
import { formatDistance, formatElevation } from '../lib/pace'
import { formatClock } from '../lib/plan'
import {
  fetchStravaRoutes,
  importStravaRouteAsTrack,
  paceFromEstimate,
  type StravaRouteSummary,
} from '../lib/strava'
import { useStrava } from '../state/StravaContext'
import { useTrackContext } from '../state/TrackContext'
import { StravaConnectButton } from './StravaAccount'
import { ToolButton } from './ui'

/** Floating import panel over the map (not a modal: nothing behind it is blocked or dimmed).
 * Opens only from the top bar's "Importar ruta" button (or after the Strava OAuth redirect)
 * and drops down from the top-right corner, under that button. Strava planned routes come
 * first: that's what you build a race strategy on. */
export function ImportPanel() {
  const { state, dispatch } = useTrackContext()
  if (!state.ui.importPanelOpen) return null

  return (
    <section className="absolute top-3 right-3 z-[1100] w-[min(26rem,calc(100%-1.5rem))] rounded-lg border border-gray-200 bg-white/95 shadow-lg backdrop-blur">
      <div className="flex items-center justify-between border-b border-gray-100 px-4 py-2.5">
        <h2 className="text-sm font-semibold text-gray-900">
          {state.track ? 'Cambiar ruta' : 'Importar ruta'}
        </h2>
        <button
          type="button"
          aria-label="Cerrar"
          className="rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-700"
          onClick={() => dispatch({ type: 'SET_IMPORT_PANEL_OPEN', open: false })}
        >
          ✕
        </button>
      </div>
      <div className="px-4 pb-3">
        {state.track && (state.zones.length > 0 || state.markers.length > 0) && (
          <p className="mt-2.5 text-xs text-gray-600">
            Tus zonas y avituallamientos se mantienen en la nueva ruta (los que queden más allá de la meta se
            quitan). Puedes deshacerlo.
          </p>
        )}
        <Tabs variant="underline">
          <TabItem title="Rutas de Strava">
            <StravaRoutesTab />
          </TabItem>
          <TabItem title="Archivo GPX">
            <GpxUploadTab />
          </TabItem>
        </Tabs>
      </div>
    </section>
  )
}

function GpxUploadTab() {
  const { dispatch } = useTrackContext()
  const [error, setError] = useState<string | null>(null)

  async function handleFile(file: File) {
    setError(null)
    try {
      const text = await file.text()
      const points = buildTrackPoints(parseGpx(text))
      if (points.length < 2)
        throw new Error('El archivo GPX tiene menos de dos puntos: no hay recorrido que planificar.')
      dispatch({
        type: 'LOAD_TRACK',
        track: {
          id: crypto.randomUUID(),
          name: parseGpxName(text, file.name.replace(/\.gpx$/i, '')),
          source: 'gpx',
          points,
          totalDistanceMeters: points.length > 0 ? points[points.length - 1].distance : 0,
          totalElevationGainMeters: totalElevationGain(points),
          createdAt: new Date().toISOString(),
        },
      })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo leer el archivo GPX.')
    }
  }

  return (
    <div className="space-y-3 py-1">
      <p className="text-xs text-gray-500">Sube un archivo .gpx con el recorrido.</p>
      <FileInput
        sizing="sm"
        accept=".gpx"
        onChange={(e) => {
          const file = e.target.files?.[0]
          if (file) void handleFile(file)
        }}
      />
      {error && <p className="text-xs text-red-600">{error}</p>}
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
        <p className="text-xs text-gray-500">
          Conecta tu cuenta de Strava para importar las rutas que has creado allí.
        </p>
        {oauthError && <p className="text-xs text-red-600">{oauthError}</p>}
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
    route.kind === 'run' ? '🏃' : route.kind === 'ride' ? '🚴' : null,
    formatDistance(route.distanceMeters),
    `↑${formatElevation(route.elevationGainMeters)}`,
    route.estimatedSeconds ? `⏱ ${formatClock(route.estimatedSeconds)}` : null,
    route.private ? 'privada' : null,
  ]
    .filter(Boolean)
    .join(' · ')
}

/** The athlete's Strava routes. Importing one also seeds the target pace from Strava's
 * estimated time when no pace has been set yet (an existing pace is never overwritten). */
function StravaRouteList() {
  const { state, dispatch } = useTrackContext()
  const { markDisconnected } = useStrava()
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
        if (!cancelled) setError(err instanceof Error ? err.message : 'Error al cargar tus rutas de Strava.')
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
      setError(err instanceof Error ? err.message : 'No se pudo importar la ruta.')
    } finally {
      setImportingId(null)
    }
  }

  if (error && !routes) return <p className="py-1 text-xs text-red-600">{error}</p>
  if (!routes) return <Spinner size="sm" className="my-3" />
  if (routes.length === 0) {
    return (
      <p className="py-1 text-xs text-gray-500">
        No tienes rutas en Strava.{' '}
        <a
          href="https://www.strava.com/routes/new"
          target="_blank"
          rel="noreferrer"
          className="font-medium text-blue-600 hover:underline"
        >
          Crea una en Strava
        </a>{' '}
        y vuelve a abrir este panel.
      </p>
    )
  }

  return (
    <div className="space-y-2">
      {error && <p className="text-xs text-red-600">{error}</p>}
      <ul className="-mx-1 max-h-[min(20rem,50vh)] divide-y divide-gray-100 overflow-y-auto">
        {routes.map((route) => (
          <li key={route.id} className="flex items-center justify-between gap-3 px-1 py-2">
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-gray-800">{route.name}</p>
              <p className="text-xs text-gray-500">{routeDetail(route)}</p>
            </div>
            <ToolButton disabled={importingId !== null} onClick={() => void handleImport(route)}>
              {importingId === route.id ? 'Importando…' : 'Importar'}
            </ToolButton>
          </li>
        ))}
      </ul>
      {state.settings.globalPaceSecPerKm === null && (
        <p className="text-[11px] text-gray-400">
          ⏱ es la estimación de Strava. Al importar, se usará como ritmo objetivo inicial.
        </p>
      )}
    </div>
  )
}
