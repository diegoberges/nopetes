import { FileInput, Spinner, TabItem, Tabs } from 'flowbite-react'
import { useEffect, useState, type ReactNode } from 'react'
import { buildTrackPoints, totalElevationGain } from '../lib/geo'
import { parseGpx, parseGpxName } from '../lib/gpx'
import { formatDistance, formatElevation } from '../lib/pace'
import {
  fetchStravaActivities,
  fetchStravaRoutes,
  importStravaActivityAsTrack,
  importStravaRouteAsTrack,
  type StravaActivitySummary,
  type StravaRouteSummary,
} from '../lib/strava'
import { useStrava } from '../state/StravaContext'
import { useTrackContext } from '../state/TrackContext'
import type { Track } from '../types/track'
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
    <section className="absolute top-3 right-3 z-[1100] w-[min(26rem,calc(100%-1.5rem))] rounded-lg border border-gray-200 bg-white/95 shadow-lg backdrop-blur dark:border-gray-700 dark:bg-gray-900/95">
      <div className="flex items-center justify-between border-b border-gray-100 px-4 py-2.5 dark:border-gray-800">
        <h2 className="text-sm font-semibold text-gray-900 dark:text-white">Importar ruta</h2>
        <button
          type="button"
          aria-label="Cerrar"
          className="rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-700 dark:hover:bg-gray-800 dark:hover:text-gray-200"
          onClick={() => dispatch({ type: 'SET_IMPORT_PANEL_OPEN', open: false })}
        >
          ✕
        </button>
      </div>
      <div className="px-4 pb-3">
        <Tabs variant="underline">
          <TabItem title="Rutas de Strava">
            <StravaRoutesTab />
          </TabItem>
          <TabItem title="Actividades">
            <StravaActivitiesTab />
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
      <p className="text-xs text-gray-500 dark:text-gray-400">Sube un archivo .gpx con el recorrido.</p>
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
        <p className="text-xs text-gray-500 dark:text-gray-400">
          Conecta tu cuenta de Strava para importar tus rutas planificadas y tus actividades.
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
      <StravaList
        load={fetchStravaRoutes}
        toTrack={importStravaRouteAsTrack}
        empty="No tienes rutas guardadas en Strava. Créalas en strava.com/routes."
        render={(route) => ({
          title: route.name,
          detail: [
            route.kind === 'run' ? '🏃' : route.kind === 'ride' ? '🚴' : null,
            formatDistance(route.distanceMeters),
            `↑${formatElevation(route.elevationGainMeters)}`,
            route.private ? 'privada' : null,
          ]
            .filter(Boolean)
            .join(' · '),
        })}
      />
    </StravaGate>
  )
}

function StravaActivitiesTab() {
  return (
    <StravaGate>
      <StravaList
        load={fetchStravaActivities}
        toTrack={importStravaActivityAsTrack}
        empty="No se encontraron actividades con recorrido."
        render={(activity) => ({
          title: activity.name,
          detail: `${formatDistance(activity.distanceMeters)} · ${new Date(activity.startDate).toLocaleDateString()}`,
        })}
      />
    </StravaGate>
  )
}

/** Loads a list of Strava items once and lets the user import one as the current track. */
function StravaList<T extends StravaRouteSummary | StravaActivitySummary>({
  load,
  toTrack,
  render,
  empty,
}: {
  load: () => Promise<T[] | null>
  toTrack: (item: T) => Promise<Track>
  render: (item: T) => { title: string; detail: string }
  empty: string
}) {
  const { dispatch } = useTrackContext()
  const { markDisconnected } = useStrava()
  const [items, setItems] = useState<T[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [importingId, setImportingId] = useState<T['id'] | null>(null)

  useEffect(() => {
    let cancelled = false
    load()
      .then((result) => {
        if (cancelled) return
        if (result === null) markDisconnected()
        else setItems(result)
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Error al cargar desde Strava.')
      })
    return () => {
      cancelled = true
    }
  }, [load, markDisconnected])

  async function handleImport(item: T) {
    setError(null)
    setImportingId(item.id)
    try {
      dispatch({ type: 'LOAD_TRACK', track: await toTrack(item) })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo importar.')
    } finally {
      setImportingId(null)
    }
  }

  if (error && !items) return <p className="py-1 text-xs text-red-600">{error}</p>
  if (!items) return <Spinner size="sm" className="my-3" />
  if (items.length === 0) return <p className="py-1 text-xs text-gray-500 dark:text-gray-400">{empty}</p>

  return (
    <div className="space-y-2">
      {error && <p className="text-xs text-red-600">{error}</p>}
      <ul className="-mx-1 max-h-[min(20rem,50vh)] divide-y divide-gray-100 overflow-y-auto dark:divide-gray-800">
        {items.map((item) => {
          const { title, detail } = render(item)
          return (
            <li key={item.id} className="flex items-center justify-between gap-3 px-1 py-2">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-gray-800 dark:text-gray-100">{title}</p>
                <p className="text-xs text-gray-500 dark:text-gray-400">{detail}</p>
              </div>
              <ToolButton disabled={importingId !== null} onClick={() => void handleImport(item)}>
                {importingId === item.id ? 'Importando…' : 'Importar'}
              </ToolButton>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
