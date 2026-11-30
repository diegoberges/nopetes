import type { VercelRequest, VercelResponse } from '@vercel/node'
import { readSession, writeSession, type StravaSession } from './session.js'

const STRAVA_API_BASE = 'https://www.strava.com/api/v3'
const STRAVA_OAUTH_TOKEN_URL = 'https://www.strava.com/oauth/token'

interface StravaTokenResponse {
  access_token: string
  refresh_token: string
  expires_at: number
  athlete?: { id: number }
}

function requireEnv(name: 'STRAVA_CLIENT_ID' | 'STRAVA_CLIENT_SECRET'): string {
  const value = process.env[name]
  if (!value) throw new Error(`${name} env var is not set.`)
  return value
}

export async function exchangeCodeForToken(code: string): Promise<StravaTokenResponse> {
  const res = await fetch(STRAVA_OAUTH_TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      client_id: requireEnv('STRAVA_CLIENT_ID'),
      client_secret: requireEnv('STRAVA_CLIENT_SECRET'),
      code,
      grant_type: 'authorization_code',
    }),
  })
  if (!res.ok) throw new Error(`Strava token exchange failed: ${res.status} ${await res.text()}`)
  return (await res.json()) as StravaTokenResponse
}

async function refreshToken(refreshToken: string): Promise<StravaTokenResponse> {
  const res = await fetch(STRAVA_OAUTH_TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      client_id: requireEnv('STRAVA_CLIENT_ID'),
      client_secret: requireEnv('STRAVA_CLIENT_SECRET'),
      refresh_token: refreshToken,
      grant_type: 'refresh_token',
    }),
  })
  if (!res.ok) throw new Error(`Strava token refresh failed: ${res.status} ${await res.text()}`)
  return (await res.json()) as StravaTokenResponse
}

const EXPIRY_SKEW_SECONDS = 120

/** Reads the session cookie and, if the access token is at/near expiry, refreshes it and
 * re-seals the cookie before returning. Returns null if there's no valid session at all —
 * callers should respond 401 in that case. */
export async function getValidSession(
  req: VercelRequest,
  res: VercelResponse,
): Promise<StravaSession | null> {
  const session = await readSession(req)
  if (!session) return null

  const nowSeconds = Math.floor(Date.now() / 1000)
  if (session.expiresAt - nowSeconds > EXPIRY_SKEW_SECONDS) return session

  const refreshed = await refreshToken(session.refreshToken)
  const next: StravaSession = {
    athleteId: session.athleteId,
    accessToken: refreshed.access_token,
    refreshToken: refreshed.refresh_token,
    expiresAt: refreshed.expires_at,
  }
  await writeSession(res, next)
  return next
}

export interface StravaActivitySummary {
  id: number
  name: string
  type: string
  distanceMeters: number
  startDate: string
}

export async function fetchAthleteActivities(accessToken: string): Promise<StravaActivitySummary[]> {
  const res = await fetch(`${STRAVA_API_BASE}/athlete/activities?per_page=30`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  })
  if (!res.ok) throw new Error(`Strava activities request failed: ${res.status}`)
  const activities = (await res.json()) as {
    id: number
    name: string
    type: string
    distance: number
    start_date: string
    start_latlng?: [number, number] | []
  }[]

  return activities
    .filter((a) => Array.isArray(a.start_latlng) && a.start_latlng.length === 2)
    .map((a) => ({
      id: a.id,
      name: a.name,
      type: a.type,
      distanceMeters: a.distance,
      startDate: a.start_date,
    }))
}

export async function fetchActivityStreams(
  accessToken: string,
  activityId: number,
): Promise<{ latlng?: { data: [number, number][] }; altitude?: { data: number[] } }> {
  const res = await fetch(
    `${STRAVA_API_BASE}/activities/${activityId}/streams?keys=latlng,altitude&key_by_type=true`,
    { headers: { Authorization: `Bearer ${accessToken}` } },
  )
  if (!res.ok) throw new Error(`Strava streams request failed: ${res.status}`)
  return (await res.json()) as { latlng?: { data: [number, number][] }; altitude?: { data: number[] } }
}

async function stravaGet<T>(accessToken: string, path: string): Promise<T> {
  const res = await fetch(`${STRAVA_API_BASE}${path}`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  })
  if (!res.ok) throw new Error(`Strava request ${path} failed: ${res.status}`)
  return (await res.json()) as T
}

export interface StravaAthlete {
  id: number
  firstName: string
  lastName: string
  avatarUrl: string | null
}

export async function fetchAthlete(accessToken: string): Promise<StravaAthlete> {
  const a = await stravaGet<{
    id: number
    firstname?: string
    lastname?: string
    profile_medium?: string
    profile?: string
  }>(accessToken, '/athlete')
  // Strava returns a relative placeholder ("avatar/athlete/medium.png") when there's no photo.
  const avatar = a.profile_medium ?? a.profile ?? null
  return {
    id: a.id,
    firstName: a.firstname ?? '',
    lastName: a.lastname ?? '',
    avatarUrl: avatar && /^https?:\/\//.test(avatar) ? avatar : null,
  }
}

export interface StravaRouteSummary {
  /** Route ids exceed Number.MAX_SAFE_INTEGER, so they're passed around as strings. */
  id: string
  name: string
  kind: 'run' | 'ride' | 'other'
  distanceMeters: number
  elevationGainMeters: number
  updatedAt: string | null
  private: boolean
}

const ROUTE_KIND: Record<number, StravaRouteSummary['kind']> = { 1: 'ride', 2: 'run' }

export async function fetchAthleteRoutes(
  accessToken: string,
  athleteId: number,
): Promise<StravaRouteSummary[]> {
  const routes = await stravaGet<
    {
      id_str: string
      name: string
      type: number
      distance: number
      elevation_gain: number
      updated_at?: string
      created_at?: string
      private: boolean
    }[]
  >(accessToken, `/athletes/${athleteId}/routes?per_page=50`)

  return routes.map((r) => ({
    id: r.id_str,
    name: r.name,
    kind: ROUTE_KIND[r.type] ?? 'other',
    distanceMeters: r.distance,
    elevationGainMeters: r.elevation_gain,
    updatedAt: r.updated_at ?? r.created_at ?? null,
    private: r.private,
  }))
}

type StreamEntry = { type: string; data: unknown[] }

/** A route's streams normalized to the same `{ latlng, altitude }` shape as activity streams.
 * The route streams endpoint answers with an array of `{ type, data }` entries. */
export async function fetchRouteStreams(
  accessToken: string,
  routeId: string,
): Promise<{ latlng?: { data: [number, number][] }; altitude?: { data: number[] } }> {
  const raw = await stravaGet<StreamEntry[] | Record<string, StreamEntry>>(
    accessToken,
    `/routes/${routeId}/streams`,
  )
  const entries = Array.isArray(raw) ? raw : Object.entries(raw).map(([type, v]) => ({ ...v, type }))
  const byType = new Map(entries.map((e) => [e.type, e.data]))
  const latlng = byType.get('latlng') as [number, number][] | undefined
  const altitude = byType.get('altitude') as number[] | undefined
  return {
    latlng: latlng ? { data: latlng } : undefined,
    altitude: altitude ? { data: altitude } : undefined,
  }
}
