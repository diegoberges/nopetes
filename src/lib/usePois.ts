import { useEffect, useMemo, useState } from 'react'
import { useTrackContext } from '../state/TrackContext'
import type { Track } from '../types/track'
import { overpassQuery, poisAlongRoute, type OverpassElement, type Poi } from './pois'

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
      if (!res.ok) throw new Error(`OpenStreetMap no respondió (${res.status})`)
      return ((await res.json()) as { elements?: OverpassElement[] }).elements ?? []
    } catch (err) {
      lastError = err
    }
  }
  throw lastError instanceof Error ? lastError : new Error('OpenStreetMap no respondió')
}
const SESSION_KEY = (trackId: string) => `run-planification:pois:${trackId}`

/** One request per route, shared by every component that shows POIs and kept for the session
 * (a reload doesn't ask Overpass again). */
const requests = new Map<string, Promise<OverpassElement[]>>()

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
    const elements = await queryOverpass(overpassQuery(track.points))
    try {
      sessionStorage.setItem(SESSION_KEY(track.id), JSON.stringify(elements))
    } catch {
      // Too big or blocked: fine, it's only a cache.
    }
    return elements
  })()
  // A failed request is forgotten so the next render can retry.
  request.catch(() => requests.delete(track.id))
  requests.set(track.id, request)
  return request
}

export interface PoisState {
  pois: Poi[]
  status: 'idle' | 'loading' | 'ready' | 'error'
}

/** Water sources, summits and passes along the current route (OpenStreetMap). Water already
 * covered by a planned drink is left out. */
export function usePois(): PoisState {
  const { state } = useTrackContext()
  const track = state.track
  const [result, setResult] = useState<{
    trackId: string
    elements: OverpassElement[] | null
    failed: boolean
  } | null>(null)

  useEffect(() => {
    if (!track || track.points.length < 2) return
    let cancelled = false
    loadElements(track).then(
      (elements) => !cancelled && setResult({ trackId: track.id, elements, failed: false }),
      () => !cancelled && setResult({ trackId: track.id, elements: null, failed: true }),
    )
    return () => {
      cancelled = true
    }
  }, [track])

  const drinkDistances = useMemo(
    () => state.markers.filter((m) => m.type === 'drink').map((m) => m.distanceMeters),
    [state.markers],
  )

  return useMemo(() => {
    if (!track) return { pois: [], status: 'idle' }
    if (!result || result.trackId !== track.id) return { pois: [], status: 'loading' }
    if (!result.elements) return { pois: [], status: result.failed ? 'error' : 'loading' }
    return { pois: poisAlongRoute(result.elements, track.points, drinkDistances), status: 'ready' }
  }, [track, result, drinkDistances])
}
