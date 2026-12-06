import type {
  AppSettings,
  FeedMarker,
  MapLayers,
  MapStyleId,
  PaceZone,
  TrackPoint,
  TrackSource,
} from '../types/track'
import type { NutritionPlan } from './nutrition'
import { canonicalUuid } from './ids'

export interface PlanSummary {
  id: string
  name: string
  notes: string
  trackSource: TrackSource
  stravaRouteId: string | null
  totalDistanceMeters: number
  totalElevationGainMeters: number
  globalPaceSecPerKm: number | null
  raceDate: string | null
  raceTime: string | null
  mapStyle: MapStyleId
  archivedAt: string | null
  isPublic: boolean
  shareToken: string | null
  lastOpenedAt: string
  version: number
  createdAt: string
  updatedAt: string
}

export interface PlanDetail extends PlanSummary {
  terrainAdjust: boolean
  mapLayers: Partial<MapLayers>
  nutrition: Partial<NutritionPlan>
  zones: PaceZone[]
  markers: FeedMarker[]
  points: TrackPoint[]
}

export class PlanConflictError extends Error {
  readonly currentVersion?: number
  constructor(currentVersion?: number) {
    super('Plan version conflict')
    this.name = 'PlanConflictError'
    this.currentVersion = currentVersion
  }
}

export class PlanApiError extends Error {
  readonly status: number
  readonly code: string
  constructor(status: number, code: string) {
    super(`Plans API error ${status}: ${code}`)
    this.name = 'PlanApiError'
    this.status = status
    this.code = code
  }
}

/**
 * Builds the URL of a single-plan endpoint. Plan ids are UUIDs, so anything else is rejected
 * before a request is made instead of being interpolated into the path.
 */
export function planUrl(id: string, suffix = ''): string {
  const safeId = canonicalUuid(id)
  if (!safeId) throw new PlanApiError(400, 'invalid_plan_id')
  return `/api/plans/${safeId}${suffix}`
}

async function parseError(res: Response): Promise<never> {
  let code = 'request_failed'
  let currentVersion: number | undefined
  try {
    const body = (await res.json()) as { error?: string; currentVersion?: number }
    if (body.error) code = body.error
    if (typeof body.currentVersion === 'number') currentVersion = body.currentVersion
  } catch {
    // Non-JSON error body
  }
  if (res.status === 409) throw new PlanConflictError(currentVersion)
  throw new PlanApiError(res.status, code)
}

function compactPoints(points: TrackPoint[]): [number, number, number, number][] {
  return points.map((p) => [
    Math.round(p.lat * 1e6) / 1e6,
    Math.round(p.lon * 1e6) / 1e6,
    Math.round(p.ele * 10) / 10,
    Math.round(p.distance * 10) / 10,
  ])
}

export async function fetchPlans(archived: 'false' | 'true' | 'all' = 'all'): Promise<PlanSummary[]> {
  const res = await fetch(`/api/plans?archived=${archived}`)
  if (!res.ok) await parseError(res)
  const data = (await res.json()) as { plans: PlanSummary[] }
  return data.plans
}

export async function fetchPlanById(id: string): Promise<PlanDetail> {
  const res = await fetch(planUrl(id))
  if (!res.ok) await parseError(res)
  const data = (await res.json()) as { plan: PlanDetail }
  return data.plan
}

export interface CreatePlanInput {
  name: string
  notes: string
  trackSource: TrackSource
  stravaRouteId?: string | null
  totalDistanceMeters: number
  totalElevationGainMeters: number
  points: TrackPoint[]
  settings: AppSettings
  zones: PaceZone[]
  markers: FeedMarker[]
}

export async function createPlan(input: CreatePlanInput): Promise<PlanDetail> {
  const res = await fetch('/api/plans', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: input.name,
      notes: input.notes,
      trackSource: input.trackSource,
      stravaRouteId: input.stravaRouteId ?? null,
      totalDistanceMeters: input.totalDistanceMeters,
      totalElevationGainMeters: input.totalElevationGainMeters,
      globalPaceSecPerKm: input.settings.globalPaceSecPerKm,
      terrainAdjust: input.settings.terrainAdjust,
      raceDate: input.settings.raceDate,
      raceTime: input.settings.raceTime,
      mapStyle: input.settings.mapStyle,
      mapLayers: input.settings.mapLayers,
      nutrition: input.settings.nutrition,
      zones: input.zones,
      markers: input.markers,
      points: compactPoints(input.points),
    }),
  })
  if (!res.ok) await parseError(res)
  const data = (await res.json()) as { plan: PlanDetail }
  return data.plan
}

export interface UpdatePlanInput {
  name?: string
  notes?: string
  globalPaceSecPerKm?: number | null
  terrainAdjust?: boolean
  raceDate?: string | null
  raceTime?: string | null
  mapStyle?: MapStyleId
  mapLayers?: MapLayers
  nutrition?: NutritionPlan
  zones?: PaceZone[]
  markers?: FeedMarker[]
  archived?: boolean
  isPublic?: boolean
  expectedVersion?: number
}

export async function updatePlan(id: string, patch: UpdatePlanInput): Promise<PlanSummary> {
  const res = await fetch(planUrl(id), {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(patch),
  })
  if (!res.ok) await parseError(res)
  const data = (await res.json()) as { plan: PlanSummary }
  return data.plan
}

export async function deletePlan(id: string): Promise<void> {
  const res = await fetch(planUrl(id), { method: 'DELETE' })
  if (!res.ok) await parseError(res)
}

export async function duplicatePlan(id: string, name?: string): Promise<PlanSummary> {
  const res = await fetch(planUrl(id, '/duplicate'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(name ? { name } : {}),
  })
  if (!res.ok) await parseError(res)
  const data = (await res.json()) as { plan: PlanSummary }
  return data.plan
}
