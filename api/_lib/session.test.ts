import type { VercelRequest, VercelResponse } from '@vercel/node'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  clearOAuthStateCookie,
  clearSession,
  readOAuthStateCookie,
  readSession,
  rejectCrossSiteRequest,
  writeOAuthStateCookie,
  writeSession,
  type StravaSession,
} from './session.js'

/** Minimal VercelResponse that records headers, status and JSON body. */
function mockRes() {
  const headers = new Map<string, unknown>()
  const res = {
    statusCode: 200,
    body: undefined as unknown,
    getHeader: (name: string) => headers.get(name.toLowerCase()),
    setHeader: (name: string, value: unknown) => {
      headers.set(name.toLowerCase(), value)
      return res
    },
    status(code: number) {
      res.statusCode = code
      return res
    },
    json(body: unknown) {
      res.body = body
      return res
    },
  }
  return res as typeof res & VercelResponse
}

function setCookies(res: ReturnType<typeof mockRes>): string[] {
  const value = res.getHeader('Set-Cookie')
  if (!value) return []
  return Array.isArray(value) ? value.map(String) : [String(value)]
}

/** Turns Set-Cookie headers into the Cookie header a browser would send back. */
function cookieHeader(res: ReturnType<typeof mockRes>): string {
  return setCookies(res)
    .map((c) => c.split(';')[0])
    .join('; ')
}

const reqWith = (headers: Record<string, string | string[] | undefined>) =>
  ({ headers }) as unknown as VercelRequest

const session: StravaSession = {
  userId: 'u1',
  athleteId: 42,
  accessToken: 'access',
  refreshToken: 'refresh',
  expiresAt: 2_000_000_000,
  scope: 'read',
}

beforeEach(() => {
  vi.stubEnv('SESSION_SECRET', 'x'.repeat(32))
})

afterEach(() => {
  vi.unstubAllEnvs()
})

describe('rejectCrossSiteRequest', () => {
  it.each([[undefined], ['same-origin'], ['none'], [['same-origin']]])('allows sec-fetch-site %j', (site) => {
    const res = mockRes()
    const headers = site === undefined ? {} : { 'sec-fetch-site': site }
    expect(rejectCrossSiteRequest(reqWith(headers), res)).toBe(false)
    expect(res.getHeader('Vary')).toBe('Sec-Fetch-Dest, Sec-Fetch-Mode, Sec-Fetch-Site')
  })

  it('rejects cross-site requests with 403', () => {
    const res = mockRes()
    expect(rejectCrossSiteRequest(reqWith({ 'sec-fetch-site': 'cross-site' }), res)).toBe(true)
    expect(res.statusCode).toBe(403)
    expect(res.body).toEqual({ error: 'forbidden_cross_site' })
  })
})

describe('session cookie', () => {
  it('round-trips a session in development (legacy cookie name, not Secure)', async () => {
    const res = mockRes()
    await writeSession(res, session)
    const cookies = setCookies(res)
    expect(cookies).toHaveLength(2)
    expect(cookies[0]).toMatch(/^app_session=/)
    expect(cookies[0]).not.toMatch(/Secure/)
    expect(cookies[1]).toMatch(/^strava_connected=1/)
    expect(await readSession(reqWith({ cookie: cookieHeader(res) }))).toEqual(session)
  })

  it('uses the __Host- cookie in production and expires the legacy one', async () => {
    vi.stubEnv('NODE_ENV', 'production')
    const res = mockRes()
    await writeSession(res, session)
    const cookies = setCookies(res)
    expect(cookies.map((c) => c.split('=')[0])).toEqual([
      '__Host-app_session',
      'app_session',
      'strava_connected',
    ])
    expect(cookies[0]).toMatch(/Secure/)
    expect(cookies[1]).toMatch(/Max-Age=0/)
    expect(await readSession(reqWith({ cookie: cookies[0].split(';')[0] }))).toEqual(session)
  })

  it('reads nothing without a cookie, with a tampered seal or with a payload lacking a token', async () => {
    expect(await readSession(reqWith({}))).toBeNull()
    expect(await readSession(reqWith({ cookie: 'app_session=garbage' }))).toBeNull()

    const res = mockRes()
    await writeSession(res, { athleteId: 1 } as unknown as StravaSession)
    expect(await readSession(reqWith({ cookie: cookieHeader(res) }))).toBeNull()
  })

  it('refuses to seal with a short secret', async () => {
    vi.stubEnv('SESSION_SECRET', 'short')
    await expect(writeSession(mockRes(), session)).rejects.toThrow(/SESSION_SECRET/)
  })

  it('clears the session and connected flag', () => {
    const dev = mockRes()
    clearSession(dev)
    expect(setCookies(dev).map((c) => c.split('=')[0])).toEqual(['app_session', 'strava_connected'])

    vi.stubEnv('NODE_ENV', 'production')
    const prod = mockRes()
    clearSession(prod)
    expect(setCookies(prod).map((c) => c.split('=')[0])).toEqual([
      '__Host-app_session',
      'app_session',
      'strava_connected',
    ])
    expect(setCookies(prod).every((c) => /Max-Age=0/.test(c))).toBe(true)
  })

  it('appends to a single Set-Cookie header already on the response', () => {
    const res = mockRes()
    res.setHeader('Set-Cookie', 'other=1')
    clearOAuthStateCookie(res)
    expect(setCookies(res)).toHaveLength(2)
    expect(setCookies(res)[0]).toBe('other=1')
  })
})

describe('OAuth state cookie', () => {
  it('writes, reads back and clears the state', () => {
    const res = mockRes()
    writeOAuthStateCookie(res, 'abc123')
    expect(readOAuthStateCookie(reqWith({ cookie: cookieHeader(res) }))).toBe('abc123')
    expect(readOAuthStateCookie(reqWith({}))).toBeUndefined()

    vi.stubEnv('NODE_ENV', 'production')
    const cleared = mockRes()
    clearOAuthStateCookie(cleared)
    expect(setCookies(cleared)[0]).toMatch(/^strava_oauth_state=;.*Max-Age=0/)
  })
})
