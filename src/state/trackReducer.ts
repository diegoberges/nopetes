import type {
  AppState,
  FeedMarker,
  MapStyleId,
  PaceZone,
  Selection,
  TimelineTool,
  Track,
} from '../types/track'

export const initialAppState: AppState = {
  track: null,
  zones: [],
  markers: [],
  settings: {
    globalPaceSecPerKm: null,
    terrainAdjust: true,
    raceDate: null,
    raceTime: null,
    mapStyle: 'road',
  },
  hoverDistanceMeters: null,
  ui: { importPanelOpen: false, tool: null, selection: null },
}

export type Action =
  | { type: 'LOAD_TRACK'; track: Track }
  | { type: 'CLEAR_TRACK' }
  | { type: 'SET_MAP_STYLE'; mapStyleId: MapStyleId }
  | { type: 'SET_GLOBAL_PACE'; paceSecPerKm: number | null }
  | { type: 'SET_TERRAIN_ADJUST'; enabled: boolean }
  | { type: 'SET_RACE_DATE'; raceDate: string | null }
  | { type: 'SET_RACE_TIME'; raceTime: string | null }
  | { type: 'ADD_ZONE'; zone: PaceZone }
  | { type: 'UPDATE_ZONE'; id: string; patch: Partial<Omit<PaceZone, 'id'>> }
  | { type: 'REMOVE_ZONE'; id: string }
  | { type: 'ADD_MARKER'; marker: FeedMarker }
  | { type: 'UPDATE_MARKER'; id: string; patch: Partial<Omit<FeedMarker, 'id'>> }
  | { type: 'REMOVE_MARKER'; id: string }
  | { type: 'SET_HOVER_DISTANCE'; distanceMeters: number | null }
  | { type: 'SET_IMPORT_PANEL_OPEN'; open: boolean }
  | { type: 'SET_TOOL'; tool: TimelineTool | null }
  | { type: 'SELECT'; selection: Selection | null }

const resetPlanUi = { tool: null, selection: null } as const

function clearSelectionIf(state: AppState, kind: Selection['kind'], id: string): AppState['ui'] {
  const sel = state.ui.selection
  return sel && sel.kind === kind && sel.id === id ? { ...state.ui, selection: null } : state.ui
}

export function trackReducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case 'LOAD_TRACK':
      return {
        ...state,
        track: action.track,
        zones: [],
        markers: [],
        hoverDistanceMeters: null,
        ui: { ...state.ui, ...resetPlanUi, importPanelOpen: false },
      }

    case 'CLEAR_TRACK':
      return {
        ...state,
        track: null,
        zones: [],
        markers: [],
        hoverDistanceMeters: null,
        ui: { ...state.ui, ...resetPlanUi, importPanelOpen: false },
      }

    case 'SET_MAP_STYLE':
      return { ...state, settings: { ...state.settings, mapStyle: action.mapStyleId } }

    case 'SET_GLOBAL_PACE':
      return { ...state, settings: { ...state.settings, globalPaceSecPerKm: action.paceSecPerKm } }

    case 'SET_TERRAIN_ADJUST':
      return { ...state, settings: { ...state.settings, terrainAdjust: action.enabled } }

    case 'SET_RACE_DATE':
      return { ...state, settings: { ...state.settings, raceDate: action.raceDate } }

    case 'SET_RACE_TIME':
      return { ...state, settings: { ...state.settings, raceTime: action.raceTime } }

    case 'ADD_ZONE':
      return {
        ...state,
        zones: [...state.zones, action.zone].sort((a, b) => a.startDistanceMeters - b.startDistanceMeters),
        ui: { ...state.ui, tool: null, selection: { kind: 'zone', id: action.zone.id } },
      }

    case 'UPDATE_ZONE':
      return {
        ...state,
        zones: state.zones.map((z) => (z.id === action.id ? { ...z, ...action.patch } : z)),
      }

    case 'REMOVE_ZONE':
      return {
        ...state,
        zones: state.zones.filter((z) => z.id !== action.id),
        ui: clearSelectionIf(state, 'zone', action.id),
      }

    case 'ADD_MARKER':
      return {
        ...state,
        markers: [...state.markers, action.marker].sort((a, b) => a.distanceMeters - b.distanceMeters),
        ui: { ...state.ui, tool: null, selection: { kind: 'marker', id: action.marker.id } },
      }

    case 'UPDATE_MARKER':
      return {
        ...state,
        markers: state.markers.map((m) => (m.id === action.id ? { ...m, ...action.patch } : m)),
      }

    case 'REMOVE_MARKER':
      return {
        ...state,
        markers: state.markers.filter((m) => m.id !== action.id),
        ui: clearSelectionIf(state, 'marker', action.id),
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
