import { DEFAULT_NUTRITION, type NutritionPlan } from '../lib/nutrition'
import { t } from '../i18n'
import type {
  AppSettings,
  AppState,
  FeedMarker,
  MapStyleId,
  Notice,
  PaceZone,
  PlanSnapshot,
  Selection,
  TimelineTool,
  Track,
  MapLayerId,
  MapLayers,
} from '../types/track'
import { formatKmShort, formatPace } from '../lib/pace'
import { hasPlanToKeep, planNameEdited, undoneText } from '../lib/routeChange'

/** How many steps undo can go back. */
export const HISTORY_LIMIT = 50

/** Everything on by default: the map shows all it knows; the runner switches off what clutters. */
export const DEFAULT_MAP_LAYERS: MapLayers = {
  relief: true,
  fountains: true,
  peaks: true,
  intakes: true,
  wind: true,
  weather: true,
}

export const initialAppState: AppState = {
  track: null,
  planName: '',
  planNotes: '',
  zones: [],
  markers: [],
  settings: {
    globalPaceSecPerKm: null,
    terrainAdjust: true,
    nutrition: DEFAULT_NUTRITION,
    raceDate: null,
    raceTime: null,
    mapStyle: 'road',
    mapLayers: DEFAULT_MAP_LAYERS,
  },
  hoverDistanceMeters: null,
  ui: { importPanelOpen: false, tool: null, selection: null, notice: null, pendingRoute: null },
  history: [],
}

export type Action =
  /** Over an open plan, without `plan`, it waits in `ui.pendingRoute` for the runner to choose:
   * `keep` carries the plan to the new route, `clean` starts a new one. */
  | { type: 'LOAD_TRACK'; track: Track; paceSecPerKm?: number | null; plan?: 'keep' | 'clean' }
  | { type: 'CANCEL_ROUTE_CHANGE' }
  | {
      type: 'LOAD_SAVED_PLAN'
      track: Track
      planName: string
      planNotes: string
      zones: PaceZone[]
      markers: FeedMarker[]
      settings: AppSettings
    }
  | { type: 'RESET_FOR_NEW_PLAN' }
  | { type: 'SET_PLAN_NAME'; name: string }
  | { type: 'SET_PLAN_NOTES'; notes: string }
  | { type: 'CLEAR_TRACK' }
  | { type: 'SET_MAP_STYLE'; mapStyleId: MapStyleId }
  | { type: 'SET_MAP_LAYER'; layer: MapLayerId; on: boolean }
  | { type: 'SET_GLOBAL_PACE'; paceSecPerKm: number | null }
  | { type: 'SET_TERRAIN_ADJUST'; enabled: boolean }
  | { type: 'SET_NUTRITION'; patch: Partial<NutritionPlan> }
  | { type: 'SET_RACE_DATE'; raceDate: string | null }
  | { type: 'SET_RACE_TIME'; raceTime: string | null }
  | { type: 'ADD_ZONE'; zone: PaceZone }
  /** `gesture`: part of a drag that already saved an undo step with CHECKPOINT. */
  | { type: 'UPDATE_ZONE'; id: string; patch: Partial<Omit<PaceZone, 'id'>>; gesture?: boolean }
  | { type: 'REMOVE_ZONE'; id: string }
  | { type: 'ADD_MARKER'; marker: FeedMarker }
  | { type: 'UPDATE_MARKER'; id: string; patch: Partial<Omit<FeedMarker, 'id'>>; gesture?: boolean }
  | { type: 'REMOVE_MARKER'; id: string }
  /** Save an undo step before a drag, whose updates then don't each add one. */
  | { type: 'CHECKPOINT' }
  | { type: 'UNDO' }
  | { type: 'DISMISS_NOTICE' }
  | { type: 'SET_HOVER_DISTANCE'; distanceMeters: number | null }
  | { type: 'SET_IMPORT_PANEL_OPEN'; open: boolean }
  | { type: 'SET_TOOL'; tool: TimelineTool | null }
  | { type: 'SELECT'; selection: Selection | null }

const resetPlanUi = { tool: null, selection: null } as const

function clearSelectionIf(state: AppState, kind: Selection['kind'], id: string): AppState['ui'] {
  const sel = state.ui.selection
  return sel?.kind === kind && sel.id === id ? { ...state.ui, selection: null } : state.ui
}

/** Whether the selected zone or marker exists in `snapshot` (other selections always do). */
function selectionIn(sel: Selection, snapshot: PlanSnapshot): boolean {
  if (sel.kind === 'zone') return snapshot.zones.some((z) => z.id === sel.id)
  if (sel.kind === 'marker') return snapshot.markers.some((m) => m.id === sel.id)
  return true
}

function feedName(type: FeedMarker['type']): string {
  return type === 'food' ? t('Comida') : t('Agua')
}

function planOf(settings: AppState['settings']): PlanSnapshot['plan'] {
  const { globalPaceSecPerKm, raceDate, raceTime, nutrition } = settings
  return { globalPaceSecPerKm, raceDate, raceTime, nutrition }
}

function sameSnapshot(a: PlanSnapshot, state: AppState): boolean {
  const s = state.settings
  return (
    a.track === state.track &&
    a.zones === state.zones &&
    a.markers === state.markers &&
    a.plan.globalPaceSecPerKm === s.globalPaceSecPerKm &&
    a.plan.raceDate === s.raceDate &&
    a.plan.raceTime === s.raceTime &&
    a.plan.nutrition === s.nutrition
  )
}

function snapshotOf(state: AppState): PlanSnapshot {
  const { track, planName, planNotes, zones, markers, settings } = state
  return { track, planName, planNotes, zones, markers, plan: planOf(settings) }
}

/** The state with the current route and plan saved as an undo step. */
function withCheckpoint(state: AppState): AppState {
  return { ...state, history: [...state.history, snapshotOf(state)].slice(-HISTORY_LIMIT) }
}

let noticeSeq = 0
function notice(text: string, struck?: string): Notice {
  noticeSeq += 1
  return struck ? { id: noticeSeq, text, struck } : { id: noticeSeq, text }
}

/** The settings of a plan not started yet; how the map is shown stays as the runner left it. */
const EMPTY_PLAN: PlanSnapshot['plan'] = {
  globalPaceSecPerKm: null,
  raceDate: null,
  raceTime: null,
  nutrition: DEFAULT_NUTRITION,
}

/** A route into an empty app, or over a plan the runner chose to drop. */
function startPlan(state: AppState, track: Track, pace: number | null): AppState {
  const replacing = state.track !== null
  return {
    ...(replacing ? withCheckpoint(state) : state),
    track,
    planName: track.name,
    planNotes: '',
    zones: [],
    markers: [],
    settings: { ...state.settings, ...EMPTY_PLAN, globalPaceSecPerKm: pace },
    hoverDistanceMeters: null,
    ui: {
      ...state.ui,
      ...resetPlanUi,
      importPanelOpen: false,
      pendingRoute: null,
      notice: replacing ? notice(t('Ruta cambiada, con un plan nuevo')) : state.ui.notice,
    },
  }
}

/** A new route under the same plan, clamped to its distance. */
function moveToRoute(state: AppState, track: Track, pace: number | null): AppState {
  const kept = fitPlanToDistance(state.zones, state.markers, track.totalDistanceMeters)
  return {
    ...withCheckpoint(state),
    ...kept,
    track,
    planName: planNameEdited(state.planName, state.track) ? state.planName : track.name,
    settings: { ...state.settings, globalPaceSecPerKm: state.settings.globalPaceSecPerKm ?? pace },
    hoverDistanceMeters: null,
    ui: {
      ...state.ui,
      ...resetPlanUi,
      importPanelOpen: false,
      pendingRoute: null,
      notice: notice(routeChangedNotice(kept.zones.length, kept.markers.length)),
    },
  }
}

function patchChanges<T extends object>(item: T, patch: Partial<T>): boolean {
  return (Object.keys(patch) as (keyof T)[]).some((k) => item[k] !== patch[k])
}

/** Zones and feeds carried over to a new route: dropped past its end, clamped to it. */
export function fitPlanToDistance(
  zones: PaceZone[],
  markers: FeedMarker[],
  total: number,
): { zones: PaceZone[]; markers: FeedMarker[] } {
  return {
    zones: zones
      .filter((z) => z.startDistanceMeters < total)
      .map((z) => ({ ...z, endDistanceMeters: Math.min(z.endDistanceMeters, total) })),
    markers: markers.filter((m) => m.distanceMeters <= total),
  }
}

/** "Ruta cambiada: se mantienen 2 zonas y 1 avituallamiento" */
function routeChangedNotice(zones: number, markers: number): string {
  return t('Ruta cambiada: se mantienen {zones} y {markers}', {
    zones: t(zones === 1 ? '{n} zona' : '{n} zonas', { n: zones }),
    markers: t(markers === 1 ? '{n} avituallamiento' : '{n} avituallamientos', { n: markers }),
  })
}

export function trackReducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case 'LOAD_TRACK': {
      const pace = action.paceSecPerKm ?? null
      if (action.plan === 'keep' && state.track) return moveToRoute(state, action.track, pace)
      if (!action.plan && hasPlanToKeep(state)) {
        return { ...state, ui: { ...state.ui, pendingRoute: { track: action.track, paceSecPerKm: pace } } }
      }
      return startPlan(state, action.track, pace)
    }

    case 'CANCEL_ROUTE_CHANGE':
      return { ...state, ui: { ...state.ui, pendingRoute: null } }

    case 'LOAD_SAVED_PLAN':
      return {
        ...initialAppState,
        track: action.track,
        planName: action.planName,
        planNotes: action.planNotes,
        zones: action.zones,
        markers: action.markers,
        settings: action.settings,
        ui: { ...initialAppState.ui, importPanelOpen: false },
      }

    case 'RESET_FOR_NEW_PLAN':
      return {
        ...initialAppState,
        ui: { ...initialAppState.ui, importPanelOpen: true },
      }

    case 'SET_PLAN_NAME':
      return state.planName === action.name ? state : { ...state, planName: action.name }

    case 'SET_PLAN_NOTES':
      return state.planNotes === action.notes ? state : { ...state, planNotes: action.notes }

    case 'CLEAR_TRACK':
      return {
        ...withCheckpoint(state),
        track: null,
        planName: '',
        planNotes: '',
        zones: [],
        markers: [],
        // Its pace, start and nutrition go too, or the next route would inherit them.
        settings: { ...state.settings, ...EMPTY_PLAN },
        hoverDistanceMeters: null,
        // The import panel stays as it was: clearing from it leaves it open for the next route.
        ui: { ...state.ui, ...resetPlanUi, notice: notice(t('Ruta y plan quitados')) },
      }

    case 'CHECKPOINT':
      return withCheckpoint(state)

    case 'UNDO': {
      // Skip steps that changed nothing (e.g. a click on a pin that didn't become a drag).
      let history = state.history
      while (history.length > 0 && sameSnapshot(history.at(-1) as PlanSnapshot, state)) {
        history = history.slice(0, -1)
      }
      const previous = history.at(-1)
      if (!previous) return history === state.history ? state : { ...state, history }
      const sel = state.ui.selection
      const stillThere = sel && selectionIn(sel, previous)
      const { plan, planName, planNotes, ...route } = previous
      const text = undoneText({ ...state, plan: planOf(state.settings) }, previous)
      return {
        ...state,
        ...route,
        ...(previous.track === state.track ? null : { planName, planNotes }),
        settings: { ...state.settings, ...plan },
        history: history.slice(0, -1),
        hoverDistanceMeters: null,
        ui: {
          ...state.ui,
          tool: null,
          selection: stillThere ? sel : null,
          notice: { ...notice(text), undone: true },
        },
      }
    }

    case 'DISMISS_NOTICE':
      return { ...state, ui: { ...state.ui, notice: null } }

    case 'SET_MAP_STYLE':
      return { ...state, settings: { ...state.settings, mapStyle: action.mapStyleId } }

    case 'SET_MAP_LAYER':
      return {
        ...state,
        settings: {
          ...state.settings,
          mapLayers: { ...DEFAULT_MAP_LAYERS, ...state.settings.mapLayers, [action.layer]: action.on },
        },
      }

    // The plan's settings are undoable steps too; a new pace (typed, or from a finish time)
    // says so, since it moves every passage time.
    case 'SET_GLOBAL_PACE': {
      const before = state.settings.globalPaceSecPerKm
      if (before === action.paceSecPerKm) return state
      return {
        ...withCheckpoint(state),
        settings: { ...state.settings, globalPaceSecPerKm: action.paceSecPerKm },
        // The first pace set needs no notice; a changed one shows what it replaced.
        ui:
          before === null
            ? state.ui
            : {
                ...state.ui,
                notice: notice(
                  action.paceSecPerKm === null
                    ? t('sin ritmo objetivo')
                    : `→ ${formatPace(action.paceSecPerKm)}/km`,
                  `${t('Ritmo')} ${formatPace(before)}`,
                ),
              },
      }
    }

    case 'SET_NUTRITION':
      return {
        ...withCheckpoint(state),
        settings: { ...state.settings, nutrition: { ...state.settings.nutrition, ...action.patch } },
      }
    case 'SET_TERRAIN_ADJUST':
      return { ...state, settings: { ...state.settings, terrainAdjust: action.enabled } }

    case 'SET_RACE_DATE':
      if (state.settings.raceDate === action.raceDate) return state
      return { ...withCheckpoint(state), settings: { ...state.settings, raceDate: action.raceDate } }

    case 'SET_RACE_TIME':
      if (state.settings.raceTime === action.raceTime) return state
      return { ...withCheckpoint(state), settings: { ...state.settings, raceTime: action.raceTime } }

    case 'ADD_ZONE':
      return {
        ...withCheckpoint(state),
        zones: [...state.zones, action.zone].sort((a, b) => a.startDistanceMeters - b.startDistanceMeters),
        ui: { ...state.ui, tool: null, selection: { kind: 'zone', id: action.zone.id, isNew: true } },
      }

    case 'UPDATE_ZONE': {
      const zone = state.zones.find((z) => z.id === action.id)
      if (!zone || !patchChanges(zone, action.patch)) return state
      return {
        ...(action.gesture ? state : withCheckpoint(state)),
        zones: state.zones.map((z) => (z.id === action.id ? { ...z, ...action.patch } : z)),
      }
    }

    case 'REMOVE_ZONE': {
      const removed = state.zones.find((z) => z.id === action.id)
      return {
        ...withCheckpoint(state),
        zones: state.zones.filter((z) => z.id !== action.id),
        ui: {
          ...clearSelectionIf(state, 'zone', action.id),
          notice: notice(
            t('eliminada'),
            removed ? t('Zona {pace}', { pace: formatPace(removed.paceSecPerKm) }) : t('Zona'),
          ),
        },
      }
    }

    case 'ADD_MARKER':
      return {
        ...withCheckpoint(state),
        markers: [...state.markers, action.marker].sort((a, b) => a.distanceMeters - b.distanceMeters),
        ui: { ...state.ui, tool: null, selection: { kind: 'marker', id: action.marker.id } },
      }

    case 'UPDATE_MARKER': {
      const marker = state.markers.find((m) => m.id === action.id)
      if (!marker || !patchChanges(marker, action.patch)) return state
      return {
        ...(action.gesture ? state : withCheckpoint(state)),
        markers: state.markers.map((m) => (m.id === action.id ? { ...m, ...action.patch } : m)),
      }
    }

    case 'REMOVE_MARKER': {
      const removed = state.markers.find((m) => m.id === action.id)
      const name = removed ? feedName(removed.type) : t('Avituallamiento')
      return {
        ...withCheckpoint(state),
        markers: state.markers.filter((m) => m.id !== action.id),
        ui: {
          ...clearSelectionIf(state, 'marker', action.id),
          notice: notice(
            t('eliminado'),
            removed ? `${name} · km ${formatKmShort(removed.distanceMeters)}` : name,
          ),
        },
      }
    }

    case 'SET_HOVER_DISTANCE':
      return { ...state, hoverDistanceMeters: action.distanceMeters }

    case 'SET_IMPORT_PANEL_OPEN':
      return { ...state, ui: { ...state.ui, importPanelOpen: action.open } }

    case 'SET_TOOL':
      return { ...state, ui: { ...state.ui, tool: action.tool, selection: null } }

    case 'SELECT':
      return { ...state, ui: { ...state.ui, selection: action.selection, tool: null } }

    default:
      return state
  }
}

/** Race start as one local timestamp, "YYYY-MM-DDTHH:MM", once both date and time are set. */
export function raceStartOf(settings: AppState['settings']): string | null {
  return settings.raceDate && settings.raceTime ? `${settings.raceDate}T${settings.raceTime}` : null
}
