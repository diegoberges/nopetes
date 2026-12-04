import type { VercelRequest, VercelResponse } from '@vercel/node'
import { rejectCrossSiteRequest } from '../../../_lib/session.js'
import { fetchRouteStreams, getValidSession } from '../../../_lib/strava.js'

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (rejectCrossSiteRequest(req, res)) return
  // Route ids are 64-bit and must stay strings (they don't fit in a JS number).
  const routeId = String(req.query.id)
  if (!/^\d{1,20}$/.test(routeId)) {
    res.status(400).json({ error: 'invalid_route_id' })
    return
  }

  const session = await getValidSession(req, res)
  if (!session) {
    res.status(401).json({ error: 'not_connected' })
    return
  }

  try {
    res.status(200).json(await fetchRouteStreams(session.accessToken, routeId))
  } catch (err) {
    console.error('Failed to fetch Strava route streams:', err)
    res.status(502).json({ error: 'strava_request_failed' })
  }
}
