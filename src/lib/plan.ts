import type { PaceZone } from '../types/track'

import { effortAt, factorAt, type EffortProfile } from './terrain'

/** A stretch of the route run at one average pace: a zone, or a gap at the global pace. */
export interface PlanSegment {
  start: number
  end: number
  /** Average pace over the stretch (sec/km), null when there's no pace for it. */
  pace: number | null
}

/** Splits [0, total] into consecutive stretches: zones at their pace, gaps at the global one. */
export function planSegments(
  zones: PaceZone[],
  globalPaceSecPerKm: number | null,
  total: number,
): PlanSegment[] {
  const sorted = zones
    .filter((z) => z.endDistanceMeters > z.startDistanceMeters)
    .sort((a, b) => a.startDistanceMeters - b.startDistanceMeters)

  const out: PlanSegment[] = []
  let cursor = 0
  for (const z of sorted) {
    if (cursor >= total) break
    const start = Math.max(z.startDistanceMeters, cursor)
    const end = Math.min(z.endDistanceMeters, total)
    if (start > cursor) out.push({ start: cursor, end: Math.min(start, total), pace: globalPaceSecPerKm })
    if (end > start) {
      out.push({ start, end, pace: z.paceSecPerKm })
      cursor = end
    } else {
      cursor = Math.max(cursor, Math.min(start, total))
    }
  }
  if (cursor < total) out.push({ start: cursor, end: total, pace: globalPaceSecPerKm })
  return out
}

/** Share of a segment's effort covered between its start and `d` (0..1). Falls back to the
 * share of distance on the flat / without a terrain profile. */
function effortShare(seg: PlanSegment, d: number, effort: EffortProfile | undefined): number {
  const length = seg.end - seg.start
  if (length <= 0) return 1
  if (!effort) return (d - seg.start) / length
  const e0 = effortAt(effort, seg.start)
  const total = effortAt(effort, seg.end) - e0
  return total > 0 ? (effortAt(effort, d) - e0) / total : (d - seg.start) / length
}

/** Pace (sec/km) at a given distance. Each zone (or gap at the global pace) keeps its pace as
 * the *average* over its stretch; with a terrain profile that time is redistributed by grade —
 * slower uphill, faster downhill — without changing the stretch's total. Null when no pace
 * applies there. */
export function paceAtDistance(
  distanceMeters: number,
  zones: PaceZone[],
  globalPaceSecPerKm: number | null,
  effort?: EffortProfile,
): number | null {
  const total = effort ? Math.max(effort.distances.at(-1) ?? 0, distanceMeters) : distanceMeters + 1
  const seg = planSegments(zones, globalPaceSecPerKm, total).find(
    (s) => distanceMeters >= s.start && distanceMeters < s.end,
  )
  if (!seg) return globalPaceSecPerKm
  if (seg.pace === null) return null
  if (!effort) return seg.pace
  const effortLength = effortAt(effort, seg.end) - effortAt(effort, seg.start)
  if (effortLength <= 0) return seg.pace
  return seg.pace * factorAt(effort, distanceMeters) * ((seg.end - seg.start) / effortLength)
}

/** Elapsed seconds to reach `distanceMeters` from the start, integrating zone paces where
 * zones apply and the global pace everywhere else (terrain-adjusted when an effort profile is
 * given). Returns null if some stretch before that distance has no pace at all. */
export function elapsedSecondsAt(
  distanceMeters: number,
  zones: PaceZone[],
  globalPaceSecPerKm: number | null,
  effort?: EffortProfile,
): number | null {
  // Without terrain, stretches only matter up to the target; with it, a stretch's time is
  // spread over its whole length, so the full route is needed.
  const total = effort ? Math.max(effort.distances.at(-1) ?? 0, distanceMeters) : distanceMeters
  let seconds = 0
  for (const seg of planSegments(zones, globalPaceSecPerKm, total)) {
    if (seg.start >= distanceMeters) break
    if (seg.pace === null) return null
    const segSeconds = ((seg.end - seg.start) / 1000) * seg.pace
    seconds += segSeconds * effortShare(seg, Math.min(seg.end, distanceMeters), effort)
  }
  return seconds
}

/** Inverse of elapsedSecondsAt: the distance reached after `seconds`, by bisection (elapsed
 * time grows monotonically with distance). Null if the plan can't be timed. */
export function distanceAtElapsed(
  seconds: number,
  total: number,
  etaAt: (d: number) => number | null,
): number | null {
  const end = etaAt(total)
  if (end === null) return null
  if (seconds <= 0) return 0
  if (seconds >= end) return total
  let lo = 0
  let hi = total
  for (let i = 0; i < 40 && hi - lo > 0.5; i++) {
    const mid = (lo + hi) / 2
    const t = etaAt(mid)
    if (t === null) return null
    if (t < seconds) lo = mid
    else hi = mid
  }
  return (lo + hi) / 2
}

/** Formats seconds as "H:MM:SS" or "M:SS". */
export function formatClock(totalSeconds: number): string {
  const s = Math.round(totalSeconds)
  const hours = Math.floor(s / 3600)
  const minutes = Math.floor((s % 3600) / 60)
  const seconds = s % 60
  const mm = hours > 0 ? minutes.toString().padStart(2, '0') : String(minutes)
  const ss = seconds.toString().padStart(2, '0')
  return hours > 0 ? `${hours}:${mm}:${ss}` : `${mm}:${ss}`
}

/** The target pace that makes the whole route take `targetSeconds`, given the zones' own
 * paces. Terrain adjustment only moves time around inside each stretch, so the total is
 * linear in the target pace: zones' time + (distance outside zones) × pace.
 * Null when zones cover the whole route (the target pace no longer matters) or the target
 * is shorter than the zones alone. */
export function paceForTotalTime(targetSeconds: number, zones: PaceZone[], total: number): number | null {
  let zoneSeconds = 0
  let freeMeters = 0
  for (const seg of planSegments(zones, null, total)) {
    if (seg.pace === null) freeMeters += seg.end - seg.start
    else zoneSeconds += ((seg.end - seg.start) / 1000) * seg.pace
  }
  if (freeMeters < 1) return null
  const pace = (targetSeconds - zoneSeconds) / (freeMeters / 1000)
  return pace > 0 ? Math.round(pace * 100) / 100 : null
}
