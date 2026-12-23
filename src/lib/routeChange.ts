import type { AppState, Track } from '../types/track'
import { t } from '../i18n'
import { exampleName } from './examplePlan'
import { formatKmShort, formatPaceUnit } from './pace'

/** The example, opened and not renamed: a plan nobody means to run. */
export function isExamplePlan(planName: string, track: Track | null): boolean {
  return track !== null && planName.trim() === exampleName(track.name)
}

/** Whether the runner named the plan, rather than it carrying its route's own name (or the
 * example's), which a new route replaces. */
export function planNameEdited(planName: string, track: Track | null): boolean {
  const name = planName.trim()
  return name !== '' && track !== null && name !== track.name && !isExamplePlan(planName, track)
}

/** What the current plan holds besides its route ("2 zonas", "ritmo 8:30/km"…): what a route
 * change would keep or drop. */
export function planContents(state: AppState): string[] {
  const { zones, markers, planNotes, settings } = state
  const out: string[] = []
  if (zones.length > 0) out.push(t(zones.length === 1 ? '{n} zona' : '{n} zonas', { n: zones.length }))
  if (markers.length > 0) {
    out.push(t(markers.length === 1 ? '{n} avituallamiento' : '{n} avituallamientos', { n: markers.length }))
  }
  if (settings.globalPaceSecPerKm !== null) {
    out.push(t('ritmo {pace}', { pace: formatPaceUnit(settings.globalPaceSecPerKm) }))
  }
  if (settings.raceDate !== null || settings.raceTime !== null) out.push(t('salida'))
  if (settings.nutrition.carbsPerHour !== null || settings.nutrition.saltEveryHour) out.push(t('hidratos'))
  if (planNotes.trim()) out.push(t('notas'))
  return out
}

/** Whether changing route has anything to ask about. */
export function hasPlanToKeep(state: AppState): boolean {
  return (
    state.track !== null && (planContents(state).length > 0 || planNameEdited(state.planName, state.track))
  )
}

type Undoable = Pick<AppState, 'track' | 'zones' | 'markers'> & {
  plan: Pick<AppState['settings'], 'globalPaceSecPerKm' | 'raceDate' | 'raceTime' | 'nutrition'>
}

/** What an undo brought back, said by name: "Zona 11:30/km recuperada". */
export function undoneText(now: Undoable, before: Undoable): string {
  if (now.track !== before.track) {
    return before.track ? t('Ruta y plan anteriores recuperados') : t('Ruta quitada')
  }
  return (
    listChange(now.zones, before.zones, (z) => t('Zona {pace}', { pace: formatPaceUnit(z.paceSecPerKm) })) ??
    listChange(
      now.markers,
      before.markers,
      (m) => `${m.type === 'food' ? t('Comida') : t('Agua')} · km ${formatKmShort(m.distanceMeters)}`,
    ) ??
    planChange(now.plan, before.plan)
  )
}

function listChange<T extends { id: string }>(
  now: T[],
  before: T[],
  name: (item: T) => string,
): string | null {
  if (now === before) return null
  const back = before.find((b) => !now.some((n) => n.id === b.id))
  if (back) return t('{name}: recuperada', { name: name(back) })
  const gone = now.find((n) => !before.some((b) => b.id === n.id))
  if (gone) return t('{name}: quitada', { name: name(gone) })
  const changed = before.find((b) => !now.includes(b))
  return changed ? t('{name}: como estaba', { name: name(changed) }) : null
}

function planChange(now: Undoable['plan'], before: Undoable['plan']): string {
  if (now.globalPaceSecPerKm !== before.globalPaceSecPerKm) {
    return before.globalPaceSecPerKm === null
      ? t('Sin ritmo objetivo, como antes')
      : t('Ritmo objetivo: vuelve a {pace}', { pace: formatPaceUnit(before.globalPaceSecPerKm) })
  }
  if (now.raceDate !== before.raceDate || now.raceTime !== before.raceTime) return t('Salida: como estaba')
  if (now.nutrition !== before.nutrition) return t('Hidratos: como estaban')
  return t('Último cambio deshecho')
}
