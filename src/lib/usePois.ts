import { useCallback, useEffect, useMemo, useState } from 'react'
import { useTrackContext } from '../state/TrackContext'
import type { Track } from '../types/track'
import { overpassQuery, poisAlongRoute, type OverpassElement, type Poi } from './pois'
import { t } from '../i18n'

/** Public Overpass instances, tried in order: the main one is often at capacity, so a mirror
 * (VK's) takes over when it fails or takes too long. */
const OVERPASS_URLS = [
  'https://overpass-api.de/api/interpreter',
  'https://maps.mail.ru/osm/tools/overpass/api/interpreter',
]
const OVERPASS_TIMEOUT_MS = 12000

async function queryOverpass(query: string): Promise<OverpassElement[]> {
  let lastError: unknown = null
  for (const url of OVERPASS_URLS) {
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: `data=${encodeURIComponent(query)}`,
        signal: AbortSignal.timeout(OVERPASS_TIMEOUT_MS),
      })
      if (!res.ok) throw new Error(t('OpenStreetMap no respondió ({status})', { status: res.status }))
      return ((await res.json()) as { elements?: OverpassElement[] }).elements ?? []
    } catch (err) {
      lastError = err
    }
  }
  throw lastError instanceof Error ? lastError : new Error(t('OpenStreetMap no respondió'))
}
const SESSION_KEY = (trackId: string) => `run-planification:pois:${trackId}`

/** One request per route, shared by every component that shows POIs and kept for the session
 * (a reload doesn't ask Overpass again). */
const requests = new Map<string, Promise<OverpassElement[]>>()
/** Waits between automatic retries when every Overpass instance fails (they are often full). */
const RETRY_DELAYS_MS = [4000, 12000]

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms))
}

function loadElements(track: Track): Promise<OverpassElement[]> {
  const cached = requests.get(track.id)
  if (cached) return cached
  const request = (async () => {
    try {
      const saved = sessionStorage.getItem(SESSION_KEY(track.id))
      if (saved) return JSON.parse(saved) as OverpassElement[]
    } catch {
      // Storage blocked or corrupt: just ask again.
    }
    const query = overpassQuery(track.points)
    let elements: OverpassElement[] | null = null
    for (let attempt = 0; elements === null; attempt++) {
      try {
        elements = await queryOverpass(query)
      } catch (err) {
        if (attempt >= RETRY_DELAYS_MS.length) throw err
        await wait(RETRY_DELAYS_MS[attempt])
      }
    }
    try {
      sessionStorage.setItem(SESSION_KEY(track.id), JSON.stringify(elements))
    } catch {
      // Too big or blocked: fine, it's only a cache.
    }
    return elements
  })()
  // A failed request is forgotten so a retry asks again.
  request.catch(() => requests.delete(track.id))
  requests.set(track.id, request)
  return request
}

export type PoisStatus = 'idle' | 'loading' | 'ready' | 'error'

export interface PoisState {
  pois: Poi[]
  status: PoisStatus
  /** Ask OpenStreetMap again after a failure. */
  retry: () => void
}

/** Water sources, summits and passes along the current route (OpenStreetMap). Water
 * already covered by a planned drink is left out. Retries on its own a couple of times, since
 * the public servers are often full, and then reports the failure. */
export function usePois(): PoisState {
  const { state } = useTrackContext()
  const track = state.track
  const [result, setResult] = useState<{
    trackId: string
    attempt: number
    elements: OverpassElement[] | null
    failed: boolean
  } | null>(null)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (!track || track.points.length < 2) return
    let cancelled = false
    loadElements(track).then(
      (elements) => !cancelled && setResult({ trackId: track.id, attempt, elements, failed: false }),
      () => !cancelled && setResult({ trackId: track.id, attempt, elements: null, failed: true }),
    )
    return () => {
      cancelled = true
    }
  }, [track, attempt])

  const drinkDistances = useMemo(
    () => state.markers.filter((m) => m.type === 'drink').map((m) => m.distanceMeters),
    [state.markers],
  )
  const retry = useCallback(() => setAttempt((n) => n + 1), [])

  return useMemo(() => {
    if (!track) return { pois: [], status: 'idle', retry }
    // A failure being retried reads as loading again until the new answer lands.
    if (!result || result.trackId !== track.id || (result.failed && result.attempt !== attempt)) {
      return { pois: [], status: 'loading', retry }
    }
    if (!result.elements) return { pois: [], status: result.failed ? 'error' : 'loading', retry }
    return { pois: poisAlongRoute(result.elements, track.points, drinkDistances), status: 'ready', retry }
  }, [track, result, attempt, drinkDistances, retry])
}
