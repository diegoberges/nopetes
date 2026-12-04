import type { VercelRequest, VercelResponse } from '@vercel/node'
import { clearOAuthStateCookie, readOAuthStateCookie, writeSession } from '../_lib/session.js'
import { exchangeCodeForToken, fetchAthlete, normalizeStravaAthlete } from '../_lib/strava.js'
import { isSupabaseConfigured } from '../_lib/supabase.js'
import { upsertStravaUser } from '../_lib/users.js'

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const { code, state, error, scope } = req.query

  if (error) {
    res.redirect(302, '/?stravaError=' + encodeURIComponent(String(error)))
    return
  }

  const expectedState = readOAuthStateCookie(req)
  clearOAuthStateCookie(res)

  if (!code || typeof code !== 'string' || !state || state !== expectedState) {
    res.redirect(302, '/?stravaError=state_mismatch')
    return
  }

  try {
    const token = await exchangeCodeForToken(code)
    let athleteId = token.athlete?.id ?? 0
    let userId: string | undefined

    if (isSupabaseConfigured()) {
      const athlete = token.athlete
        ? normalizeStravaAthlete(token.athlete)
        : await fetchAthlete(token.access_token)
      athleteId = athlete.id
      const user = await upsertStravaUser(athlete)
      userId = user.id
    }

    await writeSession(res, {
      userId,
      athleteId,
      accessToken: token.access_token,
      refreshToken: token.refresh_token,
      expiresAt: token.expires_at,
      scope: typeof scope === 'string' ? scope : undefined,
    })
    res.redirect(302, '/?stravaConnected=1')
  } catch (err) {
    console.error('Strava OAuth callback failed:', err)
    res.redirect(302, '/?stravaError=token_exchange_failed')
  }
}
