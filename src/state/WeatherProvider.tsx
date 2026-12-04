import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { fetchRouteWeather, type WeatherData } from '../lib/weather'
import { useTrackContext } from './TrackContext'
import { raceStartOf } from './trackReducer'
import { WeatherContext, type WeatherContextValue } from './WeatherContext'
import { t } from '../i18n'

const DEBOUNCE_MS = 500

function todayLocal(): string {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
}

/** Fetches hourly weather along the route for the race date whenever the track or race start
 * changes. Pace changes don't refetch: per-km weather is looked up at each km's ETA. */
export function WeatherProvider({ children }: Readonly<{ children: ReactNode }>) {
  const { state } = useTrackContext()
  const track = state.track
  const raceStart = raceStartOf(state.settings)
  // Bumped by retry() so the same route/start is fetched again.
  const [attempt, setAttempt] = useState(0)
  const requestKey = track && raceStart ? `${track.id}|${raceStart}|${attempt}` : null
  const retry = useCallback(() => setAttempt((n) => n + 1), [])

  const [result, setResult] = useState<{
    key: string
    data: WeatherData | null
    error: string | null
  } | null>(null)

  useEffect(() => {
    if (!track || !raceStart || !requestKey) return
    const controller = new AbortController()
    const timer = window.setTimeout(() => {
      fetchRouteWeather(track.points, track.totalDistanceMeters, raceStart, todayLocal(), controller.signal)
        .then((data) => setResult({ key: requestKey, data, error: null }))
        .catch((err: unknown) => {
          if (controller.signal.aborted) return
          setResult({
            key: requestKey,
            data: null,
            error: err instanceof Error ? err.message : t('No se pudo obtener el tiempo.'),
          })
        })
    }, DEBOUNCE_MS)
    return () => {
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [track, raceStart, requestKey])

  const value = useMemo<WeatherContextValue>(() => {
    if (!requestKey) return { status: 'idle', data: null, error: null, retry }
    if (result?.key !== requestKey) return { status: 'loading', data: null, error: null, retry }
    return result.error
      ? { status: 'error', data: null, error: result.error, retry }
      : { status: 'ready', data: result.data, error: null, retry }
  }, [requestKey, result, retry])

  return <WeatherContext.Provider value={value}>{children}</WeatherContext.Provider>
}
