import type { VercelRequest, VercelResponse } from '@vercel/node'
import { rejectCrossSiteRequest } from '../_lib/session.js'
import { fetchAthlete, fetchAthleteRoutes, getValidSession } from '../_lib/strava.js'

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (rejectCrossSiteRequest(req, res)) return
  const session = await getValidSession(req, res)
  if (!session) {
    res.status(401).json({ error: 'not_connected' })
    return
  }

  try {
    // Older sessions may lack the athlete id (the token response omitted it); look it up.
    const athleteId = session.athleteId || (await fetchAthlete(session.accessToken)).id
    res.status(200).json(await fetchAthleteRoutes(session.accessToken, athleteId))
  } catch (err) {
    console.error('Failed to fetch Strava routes:', err)
    res.status(502).json({ error: 'strava_request_failed' })
  }
}
