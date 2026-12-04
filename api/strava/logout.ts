import type { VercelRequest, VercelResponse } from '@vercel/node'
import { clearSession, rejectCrossSiteRequest } from '../_lib/session.js'

export default function handler(req: VercelRequest, res: VercelResponse) {
  if (rejectCrossSiteRequest(req, res)) return
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST')
    res.status(405).json({ error: 'method_not_allowed' })
    return
  }
  clearSession(res)
  // Omit "storage" so unsaved local drafts in localStorage survive disconnecting Strava.
  res.setHeader('Clear-Site-Data', '"cookies", "cache"')
  res.status(200).json({ ok: true })
}
