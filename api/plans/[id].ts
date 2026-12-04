import type { VercelRequest, VercelResponse } from '@vercel/node'
import {
  PLAN_DETAIL_COLUMNS,
  isValidUuid,
  mapPlanDetail,
  mapPlanSummary,
  requireAuthenticatedUser,
  validatePatchPlanBody,
  type PlanRow,
} from '../_lib/plans.js'
import { rejectCrossSiteRequest } from '../_lib/session.js'
import { getSupabaseAdmin } from '../_lib/supabase.js'

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (rejectCrossSiteRequest(req, res)) return
  const planId = req.query.id
  if (!isValidUuid(planId)) {
    res.status(400).json({ error: 'invalid_plan_id' })
    return
  }

  const userId = await requireAuthenticatedUser(req, res)
  if (!userId) return

  const supabase = getSupabaseAdmin()

  if (req.method === 'GET') {
    const [{ data: planData, error: planError }, { data: trackData, error: trackError }] =
      await Promise.all([
        supabase
          .from('plans')
          .select(PLAN_DETAIL_COLUMNS)
          .eq('id', planId)
          .eq('user_id', userId)
          .maybeSingle(),
        supabase.from('plan_tracks').select('points').eq('plan_id', planId).maybeSingle(),
      ])

    if (planError || trackError) {
      console.error('Failed to load plan:', planError ?? trackError)
      res.status(500).json({ error: 'plan_load_failed' })
      return
    }

    if (!planData) {
      res.status(404).json({ error: 'plan_not_found' })
      return
    }

    // Best-effort update of last_opened_at (does not bump version or fail the read).
    void supabase
      .from('plans')
      .update({ last_opened_at: new Date().toISOString() })
      .eq('id', planId)
      .eq('user_id', userId)

    res
      .status(200)
      .json({ plan: mapPlanDetail(planData as unknown as PlanRow, trackData?.points ?? []) })
    return
  }

  if (req.method === 'PATCH') {
    const validated = validatePatchPlanBody(req.body)
    if (!validated.ok) {
      res.status(400).json({ error: validated.error })
      return
    }

    const { updates, expectedVersion } = validated.value

    // Read current version first to compute next version & distinguish 404 vs 409.
    const { data: current, error: readError } = await supabase
      .from('plans')
      .select('id, version')
      .eq('id', planId)
      .eq('user_id', userId)
      .maybeSingle()

    if (readError) {
      console.error('Failed to read plan before patch:', readError)
      res.status(500).json({ error: 'plan_update_failed' })
      return
    }

    if (!current) {
      res.status(404).json({ error: 'plan_not_found' })
      return
    }

    if (expectedVersion !== undefined && current.version !== expectedVersion) {
      res.status(409).json({
        error: 'version_conflict',
        currentVersion: current.version,
      })
      return
    }

    const { data: updated, error: updateError } = await supabase
      .from('plans')
      .update({ ...updates, version: current.version + 1 })
      .eq('id', planId)
      .eq('user_id', userId)
      .eq('version', current.version)
      .select(PLAN_DETAIL_COLUMNS)
      .maybeSingle()

    if (updateError) {
      console.error('Failed to update plan:', updateError)
      res.status(500).json({ error: 'plan_update_failed' })
      return
    }

    if (!updated) {
      res.status(409).json({ error: 'version_conflict' })
      return
    }

    res.status(200).json({ plan: mapPlanSummary(updated as unknown as PlanRow) })
    return
  }

  if (req.method === 'DELETE') {
    const { data: deleted, error: deleteError } = await supabase
      .from('plans')
      .delete()
      .eq('id', planId)
      .eq('user_id', userId)
      .select('id')
      .maybeSingle()

    if (deleteError) {
      console.error('Failed to delete plan:', deleteError)
      res.status(500).json({ error: 'plan_delete_failed' })
      return
    }

    if (!deleted) {
      res.status(404).json({ error: 'plan_not_found' })
      return
    }

    res.status(200).json({ deletedId: deleted.id })
    return
  }

  res.setHeader('Allow', 'GET, PATCH, DELETE')
  res.status(405).json({ error: 'method_not_allowed' })
}
