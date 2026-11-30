import type { VercelRequest, VercelResponse } from '@vercel/node'
import { fetchAthlete, getValidSession } from '../_lib/strava.js'

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const session = await getValidSession(req, res)
  if (!session) {
    res.status(401).json({ error: 'not_connected' })
    return
  }

  try {
    res.status(200).json(await fetchAthlete(session.accessToken))
  } catch (err) {
    console.error('Failed to fetch Strava athlete:', err)
    res.status(502).json({ error: 'strava_request_failed' })
  }
}
