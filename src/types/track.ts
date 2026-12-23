import type { NutritionPlan } from '../lib/nutrition'

/** A single point of a track, after it has gone through the shared build pipeline
 * (haversine distance + elevation smoothing) — see `src/lib/geo.ts`. */
export interface TrackPoint {
  lat: number
  lon: number
  /** Smoothed elevation in meters. This is what the rest of the app renders/computes with. */
  ele: number
  /** Original, unsmoothed elevation in meters, kept around for debugging. */
  eleRaw?: number
  /** Cumulative distance in meters from the start of the track. */
  distance: number
}

export type TrackSource = 'gpx' | 'strava'

export interface Track {
  id: string
  name: string
  source: TrackSource
  /** Present when imported from a Strava route (64-bit id, kept as a string). */
  sourceRouteId?: string
  /** Sorted ascending by `distance`. */
  points: TrackPoint[]
  totalDistanceMeters: number
  totalElevationGainMeters: number
  createdAt: string
}

export type FeedMarkerType = 'food' | 'drink'

export interface FeedMarker {
  id: string
  type: FeedMarkerType
  distanceMeters: number
  label?: string
}

export interface PaceZone {
  id: string
  startDistanceMeters: number
  endDistanceMeters: number
  paceSecPerKm: number
  label?: string
}

export type MapStyleId = 'road' | 'trail'

export interface AppSettings {
  globalPaceSecPerKm: number | null
  /** Spread each stretch's time by grade (slower uphill, faster downhill), same total. */
  terrainAdjust: boolean
  /** Race day, "YYYY-MM-DD" (local at the race). With raceTime it drives the weather. */
  raceDate: string | null
  /** Race start time, "HH:MM" (local wall time at the race). */
  raceTime: string | null
  mapStyle: MapStyleId
  /** What the map shows on top of the base tiles. */
  mapLayers: MapLayers
  /** Carbohydrate strategy: the takes follow the plan's clock. */
  nutrition: NutritionPlan
}

/** Map overlays the runner can switch on and off from the map's layers card. */
export interface MapLayers {
  /** Shaded relief over the base map. */
  relief: boolean
  fountains: boolean
  peaks: boolean
  /** The nutrition takes (gels and salt) along the route. */
  intakes: boolean
  wind: boolean
  /** Temperature and humidity next to each wind arrow. */
  weather: boolean
}

export type MapLayerId = keyof MapLayers

/** What a click/drag on the timeline does: draw a pace zone or drop a feed marker. */
export type TimelineTool = 'zone' | FeedMarkerType

/** The zone or feed marker currently open in the inspector. */
/** What the inspector shows: a zone or feed of the plan, or a water source from OpenStreetMap
 * (not part of the plan until it is added as a drink). */
export type Selection =
  | {
      kind: 'zone'
      id: string
      /** Just created: the inspector opens on its pace, the one thing left to decide. */
      isNew?: boolean
    }
  | { kind: 'marker'; id: string }
  | { kind: 'poi'; id: string }

/** Short message after an action that can be undone ("~~Zona 7:00~~ eliminada · Deshacer"). */
export interface Notice {
  /** Changes on every notice so the toast restarts its timer. */
  id: number
  text: string
  /** What was cancelled, shown struck through ("nothing disappears, it cancels"). */
  struck?: string
  /** The notice of an undo itself: its button takes back one more step. */
  undone?: boolean
}

/** A route picked while a plan is open, waiting for the runner to say what happens to the plan. */
export interface PendingRoute {
  track: Track
  /** Target pace that comes with the route (Strava's estimate), used if the plan has none. */
  paceSecPerKm: number | null
}

export interface AppUiState {
  importPanelOpen: boolean
  /** Active timeline tool, or null for plain select/hover. */
  tool: TimelineTool | null
  selection: Selection | null
  notice: Notice | null
  pendingRoute: PendingRoute | null
}

/** What undo restores: the route and the plan drawn on it. */
export interface PlanSnapshot {
  track: Track | null
  /** Restored only along with the route: typing a name or a note isn't an undo step. */
  planName: string
  planNotes: string
  zones: PaceZone[]
  markers: FeedMarker[]
  /** The plan's own settings, undoable like the zones and feeds. */
  plan: PlanSettings
}

/** The settings that make the plan (pace, start, nutrition), as opposed to how it is shown. */
export type PlanSettings = Pick<AppSettings, 'globalPaceSecPerKm' | 'raceDate' | 'raceTime' | 'nutrition'>

export interface AppState {
  track: Track | null
  /** Editable display name for the current plan (defaults to `track.name`). */
  planName: string
  /** Free-form race notes (gear, pacing reminders, crew instructions). */
  planNotes: string
  zones: PaceZone[]
  markers: FeedMarker[]
  settings: AppSettings
  /** Cumulative distance in meters currently hovered on the map or the elevation profile.
   * Transient — never persisted to localStorage. */
  hoverDistanceMeters: number | null
  ui: AppUiState
  /** Undo stack, most recent last. Transient — never persisted. */
  history: PlanSnapshot[]
}

/** The subset of AppState that gets written to localStorage. */
export type PersistedAppState = Pick<
  AppState,
  'track' | 'planName' | 'planNotes' | 'zones' | 'markers' | 'settings'
>

/** A raw lat/lon/elevation point, before distance/smoothing processing — the shared shape
 * produced by both the GPX parser and the Strava streams converter. */
export interface RawPoint {
  lat: number
  lon: number
  ele: number | null
}
