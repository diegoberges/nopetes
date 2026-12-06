import type { VercelRequest, VercelResponse } from '@vercel/node'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const sessionMocks = vi.hoisted(() => ({ readSession: vi.fn(), writeSession: vi.fn() }))
vi.mock('./session.js', () => sessionMocks)

import {
  exchangeCodeForToken,
  fetchAthlete,
  fetchAthleteRoutes,
  fetchRouteStreams,
  getValidSession,
  normalizeStravaAthlete,
} from './strava.js'

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status })
const req = {} as VercelRequest
const res = {} as VercelResponse

let fetchMock: ReturnType<typeof vi.fn>

beforeEach(() => {
  vi.resetAllMocks()
  fetchMock = vi.fn()
  vi.stubGlobal('fetch', fetchMock)
  vi.stubEnv('STRAVA_CLIENT_ID', 'id')
  vi.stubEnv('STRAVA_CLIENT_SECRET', 'secret')
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
})

describe('normalizeStravaAthlete', () => {
  it('keeps absolute avatars and drops Strava placeholders', () => {
    expect(
      normalizeStravaAthlete({ id: 1, firstname: 'Ana', lastname: 'R', profile: 'https://a/p.png' }),
    ).toEqual({
      id: 1,
      firstName: 'Ana',
      lastName: 'R',
      avatarUrl: 'https://a/p.png',
    })
    expect(normalizeStravaAthlete({ id: 2, profile_medium: 'avatar/athlete/medium.png' })).toEqual({
      id: 2,
      firstName: '',
      lastName: '',
      avatarUrl: null,
    })
  })
})

describe('exchangeCodeForToken', () => {
  it('posts the authorization code with the app credentials', async () => {
    fetchMock.mockResolvedValue(json({ access_token: 'a', refresh_token: 'r', expires_at: 1 }))
    await expect(exchangeCodeForToken('code')).resolves.toMatchObject({ access_token: 'a' })
    const [url, init] = fetchMock.mock.calls[0]
    expect(url).toBe('https://www.strava.com/oauth/token')
    expect(JSON.parse(init.body)).toEqual({
      client_id: 'id',
      client_secret: 'secret',
      code: 'code',
      grant_type: 'authorization_code',
    })
  })

  it('throws on an error answer or missing credentials', async () => {
    fetchMock.mockResolvedValue(new Response('bad', { status: 400 }))
    await expect(exchangeCodeForToken('code')).rejects.toThrow('Strava token exchange failed: 400 bad')
    vi.stubEnv('STRAVA_CLIENT_ID', '')
    await expect(exchangeCodeForToken('code')).rejects.toThrow('STRAVA_CLIENT_ID env var is not set.')
  })
})

describe('getValidSession', () => {
  const now = Math.floor(Date.now() / 1000)

  it('returns null without a session', async () => {
    sessionMocks.readSession.mockResolvedValue(null)
    expect(await getValidSession(req, res)).toBeNull()
  })

  it('returns a session that is not near expiry untouched', async () => {
    const session = { athleteId: 1, accessToken: 'a', refreshToken: 'r', expiresAt: now + 3600 }
    sessionMocks.readSession.mockResolvedValue(session)
    expect(await getValidSession(req, res)).toBe(session)
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('refreshes an expiring token and re-seals the cookie', async () => {
    sessionMocks.readSession.mockResolvedValue({
      userId: 'u',
      athleteId: 1,
      scope: 'read',
      accessToken: 'old',
      refreshToken: 'r-old',
      expiresAt: now + 10,
    })
    fetchMock.mockResolvedValue(
      json({ access_token: 'new', refresh_token: 'r-new', expires_at: now + 21600 }),
    )
    const next = await getValidSession(req, res)
    expect(next).toEqual({
      userId: 'u',
      athleteId: 1,
      scope: 'read',
      accessToken: 'new',
      refreshToken: 'r-new',
      expiresAt: now + 21600,
    })
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toMatchObject({
      refresh_token: 'r-old',
      grant_type: 'refresh_token',
    })
    expect(sessionMocks.writeSession).toHaveBeenCalledWith(res, next)
  })

  it('propagates a failed refresh', async () => {
    sessionMocks.readSession.mockResolvedValue({ accessToken: 'a', refreshToken: 'r', expiresAt: 0 })
    fetchMock.mockResolvedValue(new Response('nope', { status: 401 }))
    await expect(getValidSession(req, res)).rejects.toThrow('Strava token refresh failed: 401 nope')
  })
})

describe('Strava API reads', () => {
  it('fetches the athlete with the bearer token', async () => {
    fetchMock.mockResolvedValue(json({ id: 7, firstname: 'Eva' }))
    expect(await fetchAthlete('tok')).toMatchObject({ id: 7, firstName: 'Eva' })
    expect(fetchMock).toHaveBeenCalledWith('https://www.strava.com/api/v3/athlete', {
      headers: { Authorization: 'Bearer tok' },
    })
  })

  it('throws when Strava answers with an error', async () => {
    fetchMock.mockResolvedValue(new Response('', { status: 429 }))
    await expect(fetchAthlete('tok')).rejects.toThrow('Strava request /athlete failed: 429')
  })

  it('pages through routes until a short page and normalises them', async () => {
    const route = (i: number) => ({
      id_str: String(i),
      name: `R${i}`,
      type: 2,
      distance: 1000,
      elevation_gain: 10,
      estimated_moving_time: 600,
      updated_at: 'u',
      private: false,
    })
    fetchMock
      .mockResolvedValueOnce(json(Array.from({ length: 200 }, (_, i) => route(i))))
      .mockResolvedValueOnce(
        json([
          { ...route(200), type: 1, estimated_moving_time: 0, updated_at: undefined, created_at: 'c' },
          { ...route(201), type: 9, estimated_moving_time: undefined, updated_at: undefined, private: true },
        ]),
      )
    const routes = await fetchAthleteRoutes('tok', 5)
    expect(fetchMock).toHaveBeenCalledTimes(2)
    expect(fetchMock.mock.calls[1][0]).toBe(
      'https://www.strava.com/api/v3/athletes/5/routes?per_page=200&page=2',
    )
    expect(routes).toHaveLength(202)
    expect(routes[0]).toEqual({
      id: '0',
      name: 'R0',
      kind: 'run',
      distanceMeters: 1000,
      elevationGainMeters: 10,
      estimatedSeconds: 600,
      updatedAt: 'u',
      private: false,
    })
    expect(routes[200]).toMatchObject({ kind: 'ride', estimatedSeconds: null, updatedAt: 'c' })
    expect(routes[201]).toMatchObject({
      kind: 'other',
      estimatedSeconds: null,
      updatedAt: null,
      private: true,
    })
  })

  it('normalises route streams given as an array or keyed by type', async () => {
    fetchMock.mockResolvedValueOnce(
      json([
        { type: 'latlng', data: [[1, 2]] },
        { type: 'altitude', data: [5] },
      ]),
    )
    expect(await fetchRouteStreams('tok', '99')).toEqual({
      latlng: { data: [[1, 2]] },
      altitude: { data: [5] },
    })

    fetchMock.mockResolvedValueOnce(json({ latlng: { data: [[3, 4]] } }))
    expect(await fetchRouteStreams('tok', '99')).toEqual({ latlng: { data: [[3, 4]] }, altitude: undefined })
  })
})
