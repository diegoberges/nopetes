import type { VercelRequest, VercelResponse } from '@vercel/node'
import {
  PLAN_DETAIL_COLUMNS,
  isValidUuid,
  mapPlanSummary,
  requireAuthenticatedUser,
  type PlanRow,
} from '../../_lib/plans.js'
import { rejectCrossSiteRequest } from '../../_lib/session.js'
import { getSupabaseAdmin } from '../../_lib/supabase.js'

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (rejectCrossSiteRequest(req, res)) return
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST')
    res.status(405).json({ error: 'method_not_allowed' })
    return
  }

  const planId = req.query.id
  if (!isValidUuid(planId)) {
    res.status(400).json({ error: 'invalid_plan_id' })
    return
  }

  const userId = await requireAuthenticatedUser(req, res)
  if (!userId) return

  const supabase = getSupabaseAdmin()

  const [{ data: sourcePlan, error: planError }, { data: sourceTrack, error: trackError }] =
    await Promise.all([
      supabase
        .from('plans')
        .select(PLAN_DETAIL_COLUMNS)
        .eq('id', planId)
        .eq('user_id', userId)
        .maybeSingle(),
      supabase
        .from('plan_tracks')
        .select('points, points_count')
        .eq('plan_id', planId)
        .maybeSingle(),
    ])

  if (planError || trackError) {
    console.error('Failed to read plan for duplication:', planError ?? trackError)
    res.status(500).json({ error: 'plan_duplicate_failed' })
    return
  }

  if (!sourcePlan || !sourceTrack) {
    res.status(404).json({ error: 'plan_not_found' })
    return
  }

  const src = sourcePlan as unknown as PlanRow
  const requestedName =
    req.body && typeof req.body === 'object' && typeof (req.body as Record<string, unknown>).name === 'string'
      ? (req.body as Record<string, string>).name.trim()
      : ''
  const copyName = (requestedName || `${src.name} (copia)`).slice(0, 200)

  const { data: created, error: createError } = await supabase
    .from('plans')
    .insert({
      user_id: userId,
      name: copyName,
      notes: src.notes,
      track_source: src.track_source,
      strava_route_id: src.strava_route_id,
      total_distance_meters: src.total_distance_meters,
      total_elevation_gain_meters: src.total_elevation_gain_meters,
      global_pace_sec_per_km: src.global_pace_sec_per_km,
      terrain_adjust: src.terrain_adjust,
      race_date: src.race_date,
      race_time: src.race_time,
      map_style: src.map_style,
      map_layers: src.map_layers,
      nutrition: src.nutrition,
      zones: src.zones,
      markers: src.markers,
      archived_at: null,
      is_public: false,
      schema_version: src.schema_version,
    })
    .select(PLAN_DETAIL_COLUMNS)
    .single()

  if (createError || !created) {
    console.error('Failed to insert duplicated plan:', createError)
    res.status(500).json({ error: 'plan_duplicate_failed' })
    return
  }

  const createdRow = created as unknown as PlanRow

  const { error: insertTrackError } = await supabase.from('plan_tracks').insert({
    plan_id: createdRow.id,
    points: sourceTrack.points,
    points_count: sourceTrack.points_count,
  })

  if (insertTrackError) {
    console.error('Failed to copy plan track, rolling back duplicated plan:', insertTrackError)
    await supabase.from('plans').delete().eq('id', createdRow.id).eq('user_id', userId)
    res.status(500).json({ error: 'plan_duplicate_failed' })
    return
  }

  res.status(201).json({ plan: mapPlanSummary(createdRow) })
}
