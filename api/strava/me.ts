import type { VercelRequest, VercelResponse } from '@vercel/node'
import { rejectCrossSiteRequest, writeSession } from '../_lib/session.js'
import { fetchAthlete, getValidSession } from '../_lib/strava.js'
import { isSupabaseConfigured } from '../_lib/supabase.js'
import { upsertStravaUser } from '../_lib/users.js'

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (rejectCrossSiteRequest(req, res)) return
  const session = await getValidSession(req, res)
  if (!session) {
    res.status(401).json({ error: 'not_connected' })
    return
  }

  try {
    const athlete = await fetchAthlete(session.accessToken)
    let userId = session.userId ?? null

    if (isSupabaseConfigured()) {
      const user = await upsertStravaUser(athlete)
      userId = user.id
      if (session.userId !== user.id || session.athleteId !== athlete.id) {
        await writeSession(res, { ...session, userId: user.id, athleteId: athlete.id })
      }
    }

    // Private routes need read_all; Strava lets the athlete untick it when connecting.
    const privateRoutes = session.scope === undefined ? null : session.scope.split(',').includes('read_all')
    res.status(200).json({ ...athlete, userId, privateRoutes })
  } catch (err) {
    console.error('Failed to fetch Strava athlete:', err)
    res.status(502).json({ error: 'strava_request_failed' })
  }
}
