import type { VercelRequest, VercelResponse } from '@vercel/node'
import {
  PLAN_DETAIL_COLUMNS,
  PLAN_SUMMARY_COLUMNS,
  mapPlanDetail,
  mapPlanSummary,
  requireAuthenticatedUser,
  validateCreatePlanBody,
  type PlanRow,
} from '../_lib/plans.js'
import { rejectCrossSiteRequest } from '../_lib/session.js'
import { getSupabaseAdmin } from '../_lib/supabase.js'

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (rejectCrossSiteRequest(req, res)) return
  const userId = await requireAuthenticatedUser(req, res)
  if (!userId) return

  const supabase = getSupabaseAdmin()

  if (req.method === 'GET') {
    const archivedParam = String(req.query.archived ?? 'false')
    let query = supabase
      .from('plans')
      .select(PLAN_SUMMARY_COLUMNS)
      .eq('user_id', userId)
      .order('updated_at', { ascending: false })

    if (archivedParam === 'false') {
      query = query.is('archived_at', null)
    } else if (archivedParam === 'true') {
      query = query.not('archived_at', 'is', null)
    }

    const { data, error } = await query
    if (error) {
      console.error('Failed to list plans:', error)
      res.status(500).json({ error: 'plans_list_failed' })
      return
    }

    const plans = ((data ?? []) as unknown as PlanRow[]).map(mapPlanSummary)
    res.status(200).json({ plans })
    return
  }

  if (req.method === 'POST') {
    const validated = validateCreatePlanBody(req.body)
    if (!validated.ok) {
      res.status(400).json({ error: validated.error })
      return
    }

    const { planInsert, points } = validated.value

    const { data: created, error: insertError } = await supabase
      .from('plans')
      .insert({ ...planInsert, user_id: userId })
      .select(PLAN_DETAIL_COLUMNS)
      .single()

    if (insertError || !created) {
      console.error('Failed to create plan:', insertError)
      res.status(500).json({ error: 'plan_create_failed' })
      return
    }

    const planRow = created as unknown as PlanRow

    const { error: trackError } = await supabase.from('plan_tracks').insert({
      plan_id: planRow.id,
      points,
      points_count: points.length,
    })

    if (trackError) {
      console.error('Failed to store plan track, rolling back plan:', trackError)
      await supabase.from('plans').delete().eq('id', planRow.id).eq('user_id', userId)
      res.status(500).json({ error: 'plan_track_create_failed' })
      return
    }

    res.status(201).json({ plan: mapPlanDetail(planRow, points) })
    return
  }

  res.setHeader('Allow', 'GET, POST')
  res.status(405).json({ error: 'method_not_allowed' })
}
