import { intakeLabel } from './nutrition'
import type { FeedMarker, FeedMarkerType, PaceZone, TrackPoint } from '../types/track'
import { formatDistance, formatKmShort, formatPace, formatPaceUnit } from './pace'
import { formatClock } from './plan'
import { clockAt } from './timeFormat'
import { t } from '../i18n'

/** Something worth a row of its own on the plan sheet. */
export type PlanMilestone =
  | { kind: 'start' }
  | { kind: 'finish' }
  | { kind: 'feed'; id: string; feedType: FeedMarkerType; note?: string }
  | { kind: 'zone-start'; id: string; pace: number; note?: string }
  | { kind: 'zone-end'; id: string }
  /** A carbohydrate take from the nutrition strategy, placed by the plan's clock. */
  | { kind: 'intake'; index: number; grams: number; salt: boolean }
  /** A drinking-water source near the route (OpenStreetMap), not part of the plan itself. */
  | { kind: 'water-source'; id: string; name?: string; offset: number }

export interface PlanRow {
  /** Distance from the start, meters. */
  distance: number
  /** Milestones at this distance; empty for a plain split. */
  milestones: PlanMilestone[]
  /** The row is a split (a round km), even if a take was written on it. */
  split: boolean
  /** Elapsed seconds at this distance, null when the plan can't be timed. */
  eta: number | null
  /** Seconds since the previous row, null on the first row or without timing. */
  legSeconds: number | null
  /** Average pace (sec/km) since the previous row. */
  legPace: number | null
  /** Climb and descent since the previous row, meters. */
  gain: number
  loss: number
}

export interface PlanSheetInput {
  points: TrackPoint[]
  total: number
  zones: PaceZone[]
  markers: FeedMarker[]
  etaAt: (distance: number) => number | null
  /** Water sources near the route, listed as their own rows. */
  /** Carbohydrate takes (see nutrition.ts), each a row of its own. */
  intakes?: { index: number; distance: number; seconds: number; grams: number; salt: boolean }[]
  waterSources?: { id: string; distance: number; name?: string; offset: number }[]
  /** Plain split interval (default: defaultSplitMeters(total)). */
  splitEveryMeters?: number
  /** A split this close to a milestone is dropped: the milestone row already marks the spot.
   * Defaults to a share of the split interval (100–300 m). */
  mergeWithinMeters?: number
}

/** Split intervals offered on the sheet, meters. */
export const SPLIT_OPTIONS = [1000, 2000, 5000] as const
export type SplitMeters = (typeof SPLIT_OPTIONS)[number]

/** Up to a half marathon every km tells where the climbs and the wind are; longer races read
 * better every 5 km. */
export function defaultSplitMeters(totalMeters: number): SplitMeters {
  return totalMeters <= 21_300 ? 1000 : 5000
}

function defaultMergeMeters(splitMeters: number): number {
  return Math.min(300, Math.max(100, splitMeters * 0.06))
}

/** Climb and descent between two distances along the (smoothed) track. */
export function climbBetween(points: TrackPoint[], from: number, to: number): { gain: number; loss: number } {
  let gain = 0
  let loss = 0
  let prev: number | null = null
  for (const p of points) {
    if (p.distance < from) continue
    if (p.distance > to) break
    if (prev !== null) {
      const delta = p.ele - prev
      if (delta > 0) gain += delta
      else loss -= delta
    }
    prev = p.ele
  }
  return { gain, loss }
}

/** Rows of the plan sheet: start, finish, every feed, every zone boundary and a split every
 * `splitEveryMeters`, sorted by distance, with timing and climb for each leg. */
export function buildPlanRows({
  points,
  total,
  zones,
  markers,
  etaAt,
  waterSources = [],
  intakes = [],
  splitEveryMeters = defaultSplitMeters(total),
  mergeWithinMeters = defaultMergeMeters(splitEveryMeters),
}: PlanSheetInput): PlanRow[] {
  const stops: { distance: number; milestone: PlanMilestone | null }[] = [
    { distance: 0, milestone: { kind: 'start' } },
    { distance: total, milestone: { kind: 'finish' } },
  ]
  for (const m of markers) {
    stops.push({
      distance: clamp(m.distanceMeters, 0, total),
      milestone: { kind: 'feed', id: m.id, feedType: m.type, note: m.label || undefined },
    })
  }
  for (const z of zones) {
    stops.push(
      {
        distance: clamp(z.startDistanceMeters, 0, total),
        milestone: { kind: 'zone-start', id: z.id, pace: z.paceSecPerKm, note: z.label || undefined },
      },
      { distance: clamp(z.endDistanceMeters, 0, total), milestone: { kind: 'zone-end', id: z.id } },
    )
  }
  // Splits make way only for the plan's own milestones: a nearby fountain never absorbs a
  // split, so showing fountains leaves every plan row (and its leg) as it was.
  const milestoneDistances = stops.map((s) => s.distance)
  for (let d = splitEveryMeters; d < total; d += splitEveryMeters) {
    if (milestoneDistances.some((m) => Math.abs(m - d) < mergeWithinMeters)) continue
    stops.push({ distance: d, milestone: null })
  }

  for (const w of waterSources) {
    stops.push({
      distance: clamp(w.distance, 0, total),
      milestone: { kind: 'water-source', id: w.id, name: w.name, offset: w.offset },
    })
  }
  // Group stops at the same spot (within a metre) into one row.
  stops.sort((a, b) => a.distance - b.distance)
  const grouped: StopGroup[] = []
  for (const s of stops) {
    const last = grouped.at(-1)
    if (last && Math.abs(last.distance - s.distance) < 1) {
      if (s.milestone) last.milestones.push(s.milestone)
    } else {
      grouped.push({
        distance: s.distance,
        milestones: s.milestone ? [s.milestone] : [],
        split: !s.milestone,
      })
    }
  }
  placeIntakes(grouped, intakes, etaAt, total)
  for (const g of grouped) g.milestones.sort((a, b) => MILESTONE_ORDER[a.kind] - MILESTONE_ORDER[b.kind])

  // Legs run between plan rows only: a row that just marks nearby water is not a stop of the
  // plan, so it neither starts nor ends a leg (it shows no leg figures), and showing or hiding
  // fountains never changes the paces you take to the race.
  const rows: PlanRow[] = []
  let prev: PlanRow | undefined
  for (const g of grouped) {
    const eta = etaAt(g.distance)
    // Takes and fountains mark a moment or a place along a leg; they are not stops of the plan.
    if (g.annotation ?? isAnnotationRow(g.milestones)) {
      rows.push({
        distance: g.distance,
        milestones: g.milestones,
        split: Boolean(g.split),
        eta,
        legSeconds: null,
        legPace: null,
        gain: 0,
        loss: 0,
      })
      continue
    }
    const legSeconds = prev && eta !== null && prev.eta !== null ? eta - prev.eta : null
    const legMeters = prev ? g.distance - prev.distance : 0
    const climb = prev ? climbBetween(points, prev.distance, g.distance) : { gain: 0, loss: 0 }
    rows.push({
      distance: g.distance,
      milestones: g.milestones,
      split: Boolean(g.split),
      eta,
      legSeconds,
      legPace: legSeconds !== null && legMeters > 0 ? legSeconds / (legMeters / 1000) : null,
      gain: climb.gain,
      loss: climb.loss,
    })
    prev = rows.at(-1)
  }
  return rows
}

/** Stops at one spot. `annotation`: only takes or nearby water, so no leg of its own. */
interface StopGroup {
  distance: number
  milestones: PlanMilestone[]
  annotation?: boolean
  split?: boolean
}

/** A take within this many seconds of a row of the plan is written on that row. */
export const INTAKE_SNAP_SECONDS = 90

/** Each take goes on the plan row (split, feed, zone boundary) nearest to it in time when one
 * is within ±90 s, close enough that the sheet, the map and the watch agree on where it is;
 * otherwise it gets a row of its own at its place on the route. Rows that only list nearby
 * water never take one. */
function placeIntakes(
  grouped: StopGroup[],
  intakes: NonNullable<PlanSheetInput['intakes']>,
  etaAt: (d: number) => number | null,
  total: number,
): void {
  // Fix which rows are annotations before any take lands on them: a split that gets a take
  // keeps its leg.
  for (const g of grouped) g.annotation = isAnnotationRow(g.milestones)
  const planRows = grouped.filter((g) => !g.annotation).map((g) => ({ g, eta: etaAt(g.distance) }))
  for (const take of intakes) {
    let best: { g: (typeof grouped)[number]; gap: number } | null = null
    for (const { g, eta } of planRows) {
      if (eta === null) continue
      const gap = Math.abs(eta - take.seconds)
      if (gap <= INTAKE_SNAP_SECONDS && (!best || gap < best.gap)) best = { g, gap }
    }
    const milestone: PlanMilestone = { kind: 'intake', index: take.index, grams: take.grams, salt: take.salt }
    if (best) best.g.milestones.push(milestone)
    else grouped.push({ distance: clamp(take.distance, 0, total), milestones: [milestone], annotation: true })
  }
  grouped.sort((a, b) => a.distance - b.distance)
}

/** Within a row: the end of one zone reads before the start of the next, feeds in between. */
const MILESTONE_ORDER: Record<PlanMilestone['kind'], number> = {
  start: 0,
  'zone-end': 1,
  feed: 2,
  intake: 3,
  'water-source': 4,
  'zone-start': 5,
  finish: 6,
}

/** A row holding only takes and nearby water: it shows no leg and never ends one. */
export function isAnnotationRow(milestones: PlanMilestone[]): boolean {
  return milestones.length > 0 && milestones.every((m) => m.kind === 'water-source' || m.kind === 'intake')
}

/** "Toma 2 · 30 g de hidratos + sal" or "Pastilla de sal". */
export function intakeText(m: { index: number; grams: number; salt: boolean }): string {
  return intakeLabel(m)
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.min(Math.max(v, lo), hi)
}

// ---------------------------------------------------------------------------------------
// Labels shared by the screen table, the print views and the text export

export const FEED_NAME: Record<FeedMarkerType, string> = { food: t('Comida'), drink: t('Agua') }

/** A row's hito as text: "Parcial" for a split (followed by any take written on it), else
 * its milestones. */
export function rowMilestonesText(row: Pick<PlanRow, 'milestones' | 'split'>): string {
  const text = row.milestones.map(milestoneText).join(' / ')
  if (!row.split) return text
  return text ? `${t('Parcial')} · ${text}` : t('Parcial')
}

export function milestoneText(m: PlanMilestone): string {
  switch (m.kind) {
    case 'start':
      return t('Salida')
    case 'finish':
      return t('Meta')
    case 'feed':
      return m.note ? `${FEED_NAME[m.feedType]} · ${m.note}` : FEED_NAME[m.feedType]
    case 'zone-start': {
      const zone = t('Zona {pace}', { pace: formatPaceUnit(m.pace) })
      return m.note ? `${zone} · ${m.note}` : zone
    }
    case 'zone-end':
      return t('Fin de zona')
    case 'water-source':
      return waterSourceText(m)
    case 'intake':
      return intakeText(m)
  }
}

/** "Fuente del Pino (a 60 m)": where to drink, and how far off the route. */
export function waterSourceText(m: { name?: string; offset: number }): string {
  const { name, where } = waterSourceParts(m)
  return where ? `${name} ${where}` : name
}

/** The name and the "(a 60 m)" part separately, so the distance never wraps on its own. */
export function waterSourceParts(m: { name?: string; offset: number }): { name: string; where: string } {
  return {
    name: m.name ?? t('Fuente'),
    where: m.offset >= 20 ? t('(a {m} m)', { m: Math.round(m.offset / 10) * 10 }) : '',
  }
}

/** "8,3" style km with one decimal, as on the profile axis. */
export function formatRowKm(meters: number): string {
  return formatKmShort(meters)
}

export function formatClimb(gain: number, loss: number): string {
  const g = Math.round(gain)
  const l = Math.round(loss)
  if (g === 0 && l === 0) return ''
  return [g > 0 ? `+${g}` : '', l > 0 ? `−${l}` : ''].filter(Boolean).join(' ')
}

/** Passage time for a row: clock time with a race start, elapsed time otherwise. */
export function passageText(eta: number | null, raceStart: string | null): string {
  if (eta === null) return '—'
  return raceStart ? clockAt(raceStart, eta) : formatClock(eta)
}

export interface PlanTextInput {
  title: string
  notes?: string
  raceStart: string | null
  rows: PlanRow[]
  /** Weather text per row ("18° · 72 % · 9 km/h de cara"); adds a column when any is set. */
  weatherText?: (row: PlanRow, index: number) => string
  totalDistance: number
  /** Null when the route has no altitude data. */
  totalGain: number | null
}

/** The sheet as aligned plain text, for pasting into a chat or notes. */
export function planToText({
  title,
  notes,
  raceStart,
  rows,
  totalDistance,
  totalGain,
  weatherText,
}: PlanTextInput): string {
  const meteo = weatherText ? rows.map((r, i) => weatherText(r, i)) : []
  const withMeteo = meteo.some(Boolean)
  const header = [
    'km',
    ...(raceStart ? [t('hora'), t('acum')] : [t('tiempo')]),
    t('ritmo'),
    t('desn.'),
    ...(withMeteo ? [t('meteo')] : []),
    '',
  ]
  const body = rows.map((r, i) => [
    formatRowKm(r.distance),
    passageText(r.eta, raceStart),
    ...(raceStart ? [r.eta === null ? '—' : formatClock(r.eta)] : []),
    r.legPace === null ? '' : formatPace(r.legPace),
    formatClimb(r.gain, r.loss),
    ...(withMeteo ? [meteo[i]] : []),
    rowMilestonesText(r),
  ])
  const table = [header, ...body]
  const widths = header.map((_, c) => Math.max(...table.map((row) => row[c].length)))
  const lines = table.map((row) =>
    row
      .map((cell, c) => (c === row.length - 1 ? cell : cell.padEnd(widths[c])))
      .join('  ')
      .trimEnd(),
  )

  const finish = rows.at(-1)
  const totalTime = finish?.eta ?? null
  const startLine = raceStart ? ` · ${t('salida {time}', { time: raceStart.replace('T', ' ') })}` : ''
  const summary = [
    formatDistance(totalDistance),
    totalGain === null ? null : `+${Math.round(totalGain)} m`,
    totalTime === null ? null : formatClock(totalTime),
    totalTime === null || totalDistance <= 0 ? null : formatPaceUnit(totalTime / (totalDistance / 1000)),
  ]
    .filter(Boolean)
    .join(' · ')

  const cleanNotes = notes?.trim()
  const sections = [`${title}${startLine}`, '', ...lines, '', `${t('Total')}: ${summary}`]
  if (cleanNotes) sections.push('', `${t('Notas')}:`, cleanNotes)
  return sections.join('\n')
}
