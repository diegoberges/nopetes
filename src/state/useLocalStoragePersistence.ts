import { useEffect, useRef } from 'react'
import type { AppState, PersistedAppState } from '../types/track'
import { initialAppState } from './trackReducer'

const STORAGE_KEY = 'run-planification:v1'
const DEBOUNCE_MS = 300

/** Builds the initial app state synchronously from localStorage, so the very first render
 * already has the saved track/settings (no empty flash, and components that seed local
 * input state from the store see the persisted values). Defensive against missing/corrupt
 * data — falls back to the empty initial state rather than crashing. */
export function loadInitialState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    // First visit: open the import panel straight away, loading a route is the only first step.
    // Not on a phone, where the panel is a sheet that would cover the first steps; there the
    // band's own "Importar ruta" button opens it.
    if (!raw) {
      const phone = window.matchMedia?.('(max-width: 639px)').matches ?? false
      return { ...initialAppState, ui: { ...initialAppState.ui, importPanelOpen: !phone } }
    }
    const parsed = JSON.parse(raw) as Partial<PersistedAppState> | null
    if (!parsed || typeof parsed !== 'object') return initialAppState
    const track = parsed.track ?? null
    const savedLayers = (parsed.settings?.mapLayers ?? {}) as Record<string, unknown>
    return {
      ...initialAppState,
      track,
      planName: typeof parsed.planName === 'string' && parsed.planName ? parsed.planName : (track?.name ?? ''),
      planNotes: typeof parsed.planNotes === 'string' ? parsed.planNotes : '',
      zones: Array.isArray(parsed.zones) ? parsed.zones : [],
      markers: Array.isArray(parsed.markers) ? parsed.markers : [],
      settings: {
        ...initialAppState.settings,
        ...(parsed.settings ?? {}),
        // Plans saved before a layer existed get it with its default.
        nutrition: { ...initialAppState.settings.nutrition, ...(parsed.settings?.nutrition ?? {}) },
        // Layers that no longer exist (refugios) are dropped.
        mapLayers: Object.fromEntries(
          Object.entries(initialAppState.settings.mapLayers).map(([k, on]) => [
            k,
            typeof savedLayers[k] === 'boolean' ? savedLayers[k] : on,
          ]),
        ) as typeof initialAppState.settings.mapLayers,
      },
      ui: { ...initialAppState.ui, importPanelOpen: returningFromStrava() },
    }
  } catch {
    return initialAppState
  }
}

/** True right after the Strava OAuth redirect, so the import panel reopens to pick an
 * route. Otherwise the panel only opens from the top bar button. */
function returningFromStrava(): boolean {
  const params = new URLSearchParams(window.location.search)
  return params.has('stravaConnected') || params.has('stravaError')
}

/** Persists the relevant subset of app state to localStorage on every change, debounced so
 * rapid updates (e.g. dragging a zone boundary) don't thrash storage writes. */
export function usePersistToLocalStorage(state: AppState) {
  const timeoutRef = useRef<number | undefined>(undefined)

  useEffect(() => {
    if (timeoutRef.current !== undefined) window.clearTimeout(timeoutRef.current)

    timeoutRef.current = window.setTimeout(() => {
      const persisted: PersistedAppState = {
        track: state.track,
        planName: state.planName,
        planNotes: state.planNotes,
        zones: state.zones,
        markers: state.markers,
        settings: state.settings,
      }
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(persisted))
      } catch {
        // Storage full/unavailable (e.g. private browsing) — silently skip persistence.
      }
    }, DEBOUNCE_MS)

    return () => {
      if (timeoutRef.current !== undefined) window.clearTimeout(timeoutRef.current)
    }
  }, [state.track, state.planName, state.planNotes, state.zones, state.markers, state.settings])
}
