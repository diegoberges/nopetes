import { Button, FileInput, Spinner, TabItem, Tabs } from 'flowbite-react'
import { useEffect, useState } from 'react'
import { buildTrackPoints, totalElevationGain } from '../lib/geo'
import { parseGpx, parseGpxName } from '../lib/gpx'
import {
  disconnectStrava,
  fetchStravaActivities,
  importStravaActivityAsTrack,
  type StravaActivitySummary,
} from '../lib/strava'
import { useStravaConnected } from '../lib/useStravaConnected'
import { useTrackContext } from '../state/TrackContext'
import { formatDistance } from '../lib/pace'

/** Floating import panel over the map (not a modal: nothing behind it is blocked or dimmed).
 * With no track loaded it sits centered as the starting point; otherwise it opens from the
 * top bar's "Importar ruta" and can be closed. */
export function ImportPanel() {
  const { state, dispatch } = useTrackContext()
  const hasTrack = state.track !== null
  if (hasTrack && !state.ui.importPanelOpen) return null

  return (
    <div
      className={
        hasTrack
          ? 'absolute top-3 left-14 z-[1000] w-[min(26rem,calc(100%-4.5rem))]'
          : 'pointer-events-none absolute inset-0 z-[1000] flex items-center justify-center p-4'
      }
    >
      <section className="pointer-events-auto w-full max-w-md rounded-lg border border-gray-200 bg-white/95 shadow-lg backdrop-blur dark:border-gray-700 dark:bg-gray-900/95">
        <div className="flex items-center justify-between border-b border-gray-100 px-4 py-2.5 dark:border-gray-800">
          <h2 className="text-sm font-semibold text-gray-900 dark:text-white">
            {hasTrack ? 'Importar otra ruta' : 'Empieza importando tu ruta'}
          </h2>
          {hasTrack && (
            <button
              type="button"
              aria-label="Cerrar"
              className="rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-700 dark:hover:bg-gray-800 dark:hover:text-gray-200"
              onClick={() => dispatch({ type: 'SET_IMPORT_PANEL_OPEN', open: false })}
            >
              ✕
            </button>
          )}
        </div>
        <div className="px-4 pb-3">
          <Tabs variant="underline">
            <TabItem title="Subir GPX">
              <GpxUploadTab />
            </TabItem>
            <TabItem title="Strava">
              <StravaImportTab />
            </TabItem>
          </Tabs>
        </div>
      </section>
    </div>
  )
}

function GpxUploadTab() {
  const { dispatch } = useTrackContext()
  const [error, setError] = useState<string | null>(null)

  async function handleFile(file: File) {
    setError(null)
    try {
      const text = await file.text()
      const rawPoints = parseGpx(text)
      const points = buildTrackPoints(rawPoints)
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
    <div className="space-y-3 py-2">
      <FileInput
        accept=".gpx"
        onChange={(e) => {
          const file = e.target.files?.[0]
          if (file) void handleFile(file)
        }}
      />
      {error && <p className="text-sm text-red-600">{error}</p>}
    </div>
  )
}

function StravaImportTab() {
  const { dispatch } = useTrackContext()
  const [connected, setConnected] = useStravaConnected()
  const [activities, setActivities] = useState<StravaActivitySummary[] | null>(null)
  const [importingId, setImportingId] = useState<number | null>(null)
  // After the OAuth redirect lands back on "/", surface any error Strava/the callback
  // endpoint reported (the query string itself is cleaned up in the effect below).
  const [error, setError] = useState<string | null>(() =>
    new URLSearchParams(window.location.search).get('stravaError')
      ? 'No se pudo conectar con Strava. Inténtalo de nuevo.'
      : null,
  )
  const loading = connected && activities === null && error === null

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    if (params.has('stravaConnected') || params.has('stravaError')) {
      window.history.replaceState({}, '', window.location.pathname)
    }
  }, [])

  useEffect(() => {
    if (!connected) return
    let cancelled = false
    fetchStravaActivities()
      .then((result) => {
        if (cancelled) return
        if (result === null) {
          setConnected(false)
          return
        }
        setActivities(result)
      })
      .catch(() => {
        if (!cancelled) setError('No se pudieron cargar las actividades de Strava.')
      })
    return () => {
      cancelled = true
    }
  }, [connected, setConnected])

  async function handleImport(activity: StravaActivitySummary) {
    setError(null)
    setImportingId(activity.id)
    try {
      const track = await importStravaActivityAsTrack(activity)
      dispatch({ type: 'LOAD_TRACK', track })
    } catch {
      setError('No se pudo importar esa actividad.')
    } finally {
      setImportingId(null)
    }
  }

  async function handleDisconnect() {
    await disconnectStrava()
    setConnected(false)
    setActivities(null)
  }

  if (!connected) {
    return (
      <div className="space-y-3 py-2">
        <p className="text-sm text-gray-500 dark:text-gray-400">
          Conecta tu cuenta de Strava para importar una actividad directamente.
        </p>
        {error && <p className="text-sm text-red-600">{error}</p>}
        <Button onClick={() => (window.location.href = '/api/strava/login')}>Conectar con Strava</Button>
      </div>
    )
  }

  return (
    <div className="space-y-3 py-2">
      <div className="flex items-center justify-between">
        <p className="text-sm text-gray-500 dark:text-gray-400">Tus actividades recientes:</p>
        <Button size="xs" color="light" onClick={handleDisconnect}>
          Desconectar
        </Button>
      </div>
      {error && <p className="text-sm text-red-600">{error}</p>}
      {loading && <Spinner size="sm" />}
      {!loading && activities && activities.length === 0 && (
        <p className="text-sm text-gray-400">No se encontraron actividades con recorrido.</p>
      )}
      <ul className="max-h-64 space-y-1 overflow-y-auto">
        {activities?.map((activity) => (
          <li
            key={activity.id}
            className="flex items-center justify-between gap-2 rounded border border-gray-200 p-2 dark:border-gray-700"
          >
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-gray-800 dark:text-gray-100">{activity.name}</p>
              <p className="text-xs text-gray-400">
                {formatDistance(activity.distanceMeters)} ·{' '}
                {new Date(activity.startDate).toLocaleDateString()}
              </p>
            </div>
            <Button size="xs" disabled={importingId === activity.id} onClick={() => handleImport(activity)}>
              {importingId === activity.id ? 'Importando…' : 'Importar'}
            </Button>
          </li>
        ))}
      </ul>
    </div>
  )
}
