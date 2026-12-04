import { buildTrackPoints, totalElevationGain } from './geo'
import type { RawPoint, Track } from '../types/track'
import { t } from '../i18n'

export interface StravaAthlete {
  id: number
  firstName: string
  lastName: string
  avatarUrl: string | null
  /** Whether private routes can be listed (read_all granted); null when unknown. */
  privateRoutes?: boolean | null
}

export interface StravaRouteSummary {
  id: string
  name: string
  kind: 'run' | 'ride' | 'other'
  distanceMeters: number
  elevationGainMeters: number
  /** Strava's estimate of the athlete's moving time for the route, in seconds. */
  estimatedSeconds: number | null
  updatedAt: string | null
  private: boolean
}

export interface StravaStreams {
  latlng?: { data: [number, number][] }
  altitude?: { data: number[] }
}

/** GET a Strava proxy endpoint. Returns `null` when the user isn't connected (401) so callers
 * can show "Connect" instead of treating it as a hard error. */
async function getJson<T>(path: string, errorMessage: string): Promise<T | null> {
  const res = await fetch(path, { credentials: 'include' })
  if (res.status === 401) return null
  if (!res.ok) throw new Error(errorMessage)
  return res.json()
}

export function fetchStravaAthlete(): Promise<StravaAthlete | null> {
  return getJson('/api/strava/me', t('No se pudo cargar tu perfil de Strava.'))
}

export function fetchStravaRoutes(): Promise<StravaRouteSummary[] | null> {
  return getJson('/api/strava/routes', t('No se pudieron cargar tus rutas de Strava.'))
}

/** Converts Strava lat/lng + altitude streams into a Track, through the exact same build
 * pipeline (`buildTrackPoints`) used for GPX uploads — so the rest of the app never needs to
 * know where a track came from. */
export function trackFromStreams(streams: StravaStreams, meta: Pick<Track, 'name'> & Partial<Track>): Track {
  const latlng = streams.latlng?.data ?? []
  const altitude = streams.altitude?.data ?? []
  if (latlng.length === 0) throw new Error(t('La ruta no tiene recorrido.'))

  const rawPoints: RawPoint[] = latlng.map(([lat, lon], i) => ({ lat, lon, ele: altitude[i] ?? null }))
  const points = buildTrackPoints(rawPoints)

  return {
    id: crypto.randomUUID(),
    source: 'strava',
    points,
    totalDistanceMeters: points.length > 0 ? points[points.length - 1].distance : 0,
    totalElevationGainMeters: totalElevationGain(points),
    createdAt: new Date().toISOString(),
    ...meta,
  }
}

async function fetchStreams(path: string): Promise<StravaStreams> {
  const streams = await getJson<StravaStreams>(path, t('No se pudo cargar el recorrido desde Strava.'))
  if (!streams) throw new Error(t('Tu sesión de Strava ha caducado. Vuelve a conectar.'))
  return streams
}

export async function importStravaRouteAsTrack(route: StravaRouteSummary): Promise<Track> {
  const streams = await fetchStreams(`/api/strava/routes/${route.id}/streams`)
  return trackFromStreams(streams, { name: route.name, sourceRouteId: route.id })
}

export async function disconnectStrava(): Promise<void> {
  await fetch('/api/strava/logout', { method: 'POST', credentials: 'include' })
}

/** Target pace (sec/km) implied by Strava's estimated time for a route, or null. */
export function paceFromEstimate(estimatedSeconds: number | null, distanceMeters: number): number | null {
  if (!estimatedSeconds || distanceMeters <= 0) return null
  return Math.round(estimatedSeconds / (distanceMeters / 1000))
}
