import { sealData, unsealData } from 'iron-session'
import { parseCookie, stringifySetCookie } from 'cookie'
import type { VercelRequest, VercelResponse } from '@vercel/node'

export interface StravaSession {
  /** Internal UUID from `public.users` in Supabase (absent only on legacy pre-DB cookies). */
  userId?: string
  athleteId: number
  accessToken: string
  refreshToken: string
  /** Unix seconds, as returned by Strava's token endpoint. */
  expiresAt: number
  /** Scopes the athlete actually granted (Strava lets them untick some), e.g. "read,read_all".
   * Missing on sessions created before it was recorded. */
  scope?: string
}

const HOST_SESSION_COOKIE_NAME = '__Host-app_session'
const LEGACY_SESSION_COOKIE_NAME = 'app_session'
const CONNECTED_FLAG_COOKIE_NAME = 'strava_connected'
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 30 // 30 days

function sessionCookieName(isProd: boolean): string {
  // __Host- requires Secure + Path=/ + no Domain; use it in production and fall back in HTTP dev.
  return isProd ? HOST_SESSION_COOKIE_NAME : LEGACY_SESSION_COOKIE_NAME
}

/** Rejects cross-site requests to internal API endpoints using Fetch Metadata before auth/DB. */
export function rejectCrossSiteRequest(req: VercelRequest, res: VercelResponse): boolean {
  res.setHeader('Vary', 'Sec-Fetch-Dest, Sec-Fetch-Mode, Sec-Fetch-Site')
  const raw = req.headers['sec-fetch-site']
  const site = Array.isArray(raw) ? raw[0] : raw
  if (!site || site === 'same-origin' || site === 'none') return false
  res.status(403).json({ error: 'forbidden_cross_site' })
  return true
}

function sessionPassword(): string {
  const secret = process.env.SESSION_SECRET
  if (!secret || secret.length < 32) {
    throw new Error(
      'SESSION_SECRET env var is missing or shorter than 32 characters (required by iron-session).',
    )
  }
  return secret
}

export async function readSession(req: VercelRequest): Promise<StravaSession | null> {
  const cookies = parseCookie(req.headers.cookie ?? '')
  const seal = cookies[HOST_SESSION_COOKIE_NAME] ?? cookies[LEGACY_SESSION_COOKIE_NAME]
  if (!seal) return null
  try {
    const data = await unsealData<StravaSession>(seal, { password: sessionPassword() })
    if (!data || typeof data.accessToken !== 'string') return null
    return data
  } catch {
    return null
  }
}

export async function writeSession(res: VercelResponse, session: StravaSession): Promise<void> {
  const seal = await sealData(session, { password: sessionPassword(), ttl: SESSION_MAX_AGE_SECONDS })
  const isProd = process.env.NODE_ENV === 'production'
  appendSetCookie(
    res,
    stringifySetCookie({
      name: sessionCookieName(isProd),
      value: seal,
      httpOnly: true,
      secure: isProd,
      sameSite: 'lax',
      path: '/',
      maxAge: SESSION_MAX_AGE_SECONDS,
    }),
  )
  if (isProd) {
    // Expire any pre-migration cookie name once upgraded to __Host-app_session.
    appendSetCookie(
      res,
      stringifySetCookie({
        name: LEGACY_SESSION_COOKIE_NAME,
        value: '',
        httpOnly: true,
        secure: true,
        sameSite: 'lax',
        path: '/',
        maxAge: 0,
      }),
    )
  }
  // Non-sensitive flag so client-side JS can show "connected" UI without ever reading the
  // actual token/session cookie (which stays httpOnly).
  appendSetCookie(
    res,
    stringifySetCookie({
      name: CONNECTED_FLAG_COOKIE_NAME,
      value: '1',
      httpOnly: false,
      secure: isProd,
      sameSite: 'lax',
      path: '/',
      maxAge: SESSION_MAX_AGE_SECONDS,
    }),
  )
}

export function clearSession(res: VercelResponse): void {
  const isProd = process.env.NODE_ENV === 'production'
  const sessionNames = isProd
    ? [HOST_SESSION_COOKIE_NAME, LEGACY_SESSION_COOKIE_NAME]
    : [LEGACY_SESSION_COOKIE_NAME]
  for (const name of sessionNames) {
    appendSetCookie(
      res,
      stringifySetCookie({
        name,
        value: '',
        httpOnly: true,
        path: '/',
        maxAge: 0,
        secure: isProd,
        sameSite: 'lax',
      }),
    )
  }
  appendSetCookie(
    res,
    stringifySetCookie({
      name: CONNECTED_FLAG_COOKIE_NAME,
      value: '',
      httpOnly: false,
      path: '/',
      maxAge: 0,
      secure: isProd,
      sameSite: 'lax',
    }),
  )
}

/** Sets a short-lived cookie carrying the OAuth `state` CSRF token. */
export function writeOAuthStateCookie(res: VercelResponse, state: string): void {
  const isProd = process.env.NODE_ENV === 'production'
  appendSetCookie(
    res,
    stringifySetCookie({
      name: 'strava_oauth_state',
      value: state,
      httpOnly: true,
      secure: isProd,
      sameSite: 'lax',
      path: '/',
      maxAge: 600,
    }),
  )
}

export function readOAuthStateCookie(req: VercelRequest): string | undefined {
  return parseCookie(req.headers.cookie ?? '')['strava_oauth_state']
}

export function clearOAuthStateCookie(res: VercelResponse): void {
  const isProd = process.env.NODE_ENV === 'production'
  appendSetCookie(
    res,
    stringifySetCookie({
      name: 'strava_oauth_state',
      value: '',
      httpOnly: true,
      path: '/',
      maxAge: 0,
      secure: isProd,
      sameSite: 'lax',
    }),
  )
}

/** Appends a Set-Cookie header without clobbering ones already set on this response
 * (writeSession sets two cookies, callback.ts also clears the oauth-state cookie). */
function appendSetCookie(res: VercelResponse, cookie: string): void {
  const existing = res.getHeader('Set-Cookie')
  if (!existing) {
    res.setHeader('Set-Cookie', cookie)
  } else if (Array.isArray(existing)) {
    res.setHeader('Set-Cookie', [...existing, cookie])
  } else {
    res.setHeader('Set-Cookie', [String(existing), cookie])
  }
}
