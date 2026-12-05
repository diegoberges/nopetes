import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { DEFAULT_NUTRITION } from '../lib/nutrition'
import {
  PlanApiError,
  PlanConflictError,
  createPlan,
  deletePlan,
  duplicatePlan,
  fetchPlanById,
  fetchPlans,
  updatePlan,
  type PlanSummary,
} from '../lib/plansApi'
import type { AppSettings, AppState, Track } from '../types/track'
import { PlansContext, type SaveStatus } from './PlansContext'
import { useStrava } from './StravaContext'
import { useTrackContext } from './TrackContext'
import { DEFAULT_MAP_LAYERS } from './trackReducer'
import { t } from '../i18n'

const ACTIVE_PLAN_STORAGE_KEY = 'nopetes:activePlan:v1'
const AUTOSAVE_DEBOUNCE_MS = 1000

interface StoredActiveMeta {
  id: string
  version: number
  trackId: string
}

function readStoredActiveMeta(): StoredActiveMeta | null {
  try {
    const raw = localStorage.getItem(ACTIVE_PLAN_STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<StoredActiveMeta>
    if (
      typeof parsed.id === 'string' &&
      typeof parsed.version === 'number' &&
      typeof parsed.trackId === 'string'
    ) {
      return { id: parsed.id, version: parsed.version, trackId: parsed.trackId }
    }
    return null
  } catch {
    return null
  }
}

function writeStoredActiveMeta(meta: StoredActiveMeta | null): void {
  try {
    if (meta) localStorage.setItem(ACTIVE_PLAN_STORAGE_KEY, JSON.stringify(meta))
    else localStorage.removeItem(ACTIVE_PLAN_STORAGE_KEY)
  } catch {
    // Ignore storage errors
  }
}

/** Stable fingerprint of the editable fields that get persisted in `PATCH /api/plans/[id]`. */
function editableFingerprint(state: AppState): string {
  return JSON.stringify({
    name: state.planName.trim() || state.track?.name || '',
    notes: state.planNotes,
    zones: state.zones,
    markers: state.markers,
    settings: state.settings,
  })
}

export function PlansProvider({ children }: { children: ReactNode }) {
  const { status: stravaStatus } = useStrava()
  const { state, dispatch } = useTrackContext()

  const [plans, setPlans] = useState<PlanSummary[]>([])
  const [plansLoading, setPlansLoading] = useState(false)
  const [plansError, setPlansError] = useState<string | null>(null)
  const [drawerOpen, setDrawerOpen] = useState(false)

  const initialMeta = useMemo(() => {
    const stored = readStoredActiveMeta()
    return stored && state.track && stored.trackId === state.track.id ? stored : null
    // Only evaluate once on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const [activePlanId, setActivePlanId] = useState<string | null>(initialMeta?.id ?? null)
  const [activePlanVersion, setActivePlanVersion] = useState<number | null>(initialMeta?.version ?? null)
  const [saveStatus, setSaveStatus] = useState<SaveStatus>(initialMeta ? 'saved' : 'idle')
  const [recentlySaved, setRecentlySaved] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)

  const lastSavedFingerprintRef = useRef<string | null>(initialMeta ? editableFingerprint(state) : null)
  const activeTrackIdRef = useRef<string | null>(initialMeta?.trackId ?? null)
  /** Remembers the last detached cloud link so pressing Undo after "Quitar ruta" / "Cambiar ruta"
   * transparently re-attaches the saved plan instead of silently turning it into an orphan draft. */
  const detachedPlanRef = useRef<{
    id: string
    version: number
    trackId: string
    fingerprint: string | null
  } | null>(null)
  const autosaveTimerRef = useRef<number | undefined>(undefined)
  const savedNoticeTimerRef = useRef<number | undefined>(undefined)
  const inFlightRef = useRef(false)

  const flashSavedNotice = useCallback(() => {
    if (savedNoticeTimerRef.current !== undefined) window.clearTimeout(savedNoticeTimerRef.current)
    setRecentlySaved(true)
    savedNoticeTimerRef.current = window.setTimeout(() => {
      setRecentlySaved(false)
      savedNoticeTimerRef.current = undefined
    }, 2000)
  }, [])

  useEffect(() => {
    return () => {
      if (savedNoticeTimerRef.current !== undefined) window.clearTimeout(savedNoticeTimerRef.current)
    }
  }, [])

  const isConnected = stravaStatus === 'connected'

  const setActivePlan = useCallback((id: string | null, version: number | null, trackId: string | null) => {
    setActivePlanId(id)
    setActivePlanVersion(version)
    activeTrackIdRef.current = trackId
    if (id && version !== null && trackId) {
      writeStoredActiveMeta({ id, version, trackId })
    } else {
      writeStoredActiveMeta(null)
    }
  }, [])

  // If the user replaces the track or clears it, detach from the previous cloud plan
  // (remembering the link so Undo restores it seamlessly).
  useEffect(() => {
    if (activePlanId) {
      if (!state.track || (activeTrackIdRef.current && state.track.id !== activeTrackIdRef.current)) {
        if (activePlanVersion !== null && activeTrackIdRef.current) {
          detachedPlanRef.current = {
            id: activePlanId,
            version: activePlanVersion,
            trackId: activeTrackIdRef.current,
            fingerprint: lastSavedFingerprintRef.current,
          }
        }
        setActivePlan(null, null, null)
        lastSavedFingerprintRef.current = null
        setSaveStatus('idle')
        setSaveError(null)
      }
      return
    }
    const prev = detachedPlanRef.current
    if (prev && state.track && state.track.id === prev.trackId) {
      detachedPlanRef.current = null
      lastSavedFingerprintRef.current = prev.fingerprint
      setActivePlan(prev.id, prev.version, prev.trackId)
      setSaveStatus('saved')
    }
  }, [activePlanId, activePlanVersion, state.track, setActivePlan])

  const refreshPlans = useCallback(async () => {
    if (!isConnected) {
      setPlans([])
      setPlansError(null)
      return
    }
    setPlansLoading(true)
    setPlansError(null)
    try {
      const list = await fetchPlans('all')
      setPlans(list)
    } catch (err) {
      if (err instanceof PlanApiError && err.code === 'database_not_configured') {
        setPlansError(t('El guardado en la nube no está disponible ahora mismo.'))
      } else {
        setPlansError(t('No se pudieron cargar tus planes.'))
      }
    } finally {
      setPlansLoading(false)
    }
  }, [isConnected])

  useEffect(() => {
    if (isConnected) {
      void refreshPlans()
    } else if (stravaStatus === 'disconnected') {
      setPlans([])
      setPlansError(null)
      setDrawerOpen(false)
    }
  }, [isConnected, stravaStatus, refreshPlans])

  const cancelAutosaveTimer = useCallback(() => {
    if (autosaveTimerRef.current !== undefined) {
      window.clearTimeout(autosaveTimerRef.current)
      autosaveTimerRef.current = undefined
    }
  }, [])

  const saveNow = useCallback(
    async (opts?: { force?: boolean }): Promise<boolean> => {
      if (!isConnected || !state.track || inFlightRef.current) return false
      cancelAutosaveTimer()

      const name = state.planName.trim() || state.track.name
      const fingerprint = editableFingerprint(state)

      inFlightRef.current = true
      setRecentlySaved(false)
      setSaveStatus('saving')
      setSaveError(null)

      try {
        if (!activePlanId) {
          const created = await createPlan({
            name,
            notes: state.planNotes,
            trackSource: state.track.source,
            stravaRouteId: state.track.sourceRouteId ?? null,
            totalDistanceMeters: state.track.totalDistanceMeters,
            totalElevationGainMeters: state.track.totalElevationGainMeters,
            points: state.track.points,
            settings: state.settings,
            zones: state.zones,
            markers: state.markers,
          })
          lastSavedFingerprintRef.current = fingerprint
          setActivePlan(created.id, created.version, state.track.id)
          setSaveStatus('saved')
          flashSavedNotice()
          setPlans((prev) => [created, ...prev.filter((p) => p.id !== created.id)])
          return true
        } else {
          const updated = await updatePlan(activePlanId, {
            name,
            notes: state.planNotes,
            globalPaceSecPerKm: state.settings.globalPaceSecPerKm,
            terrainAdjust: state.settings.terrainAdjust,
            raceDate: state.settings.raceDate,
            raceTime: state.settings.raceTime,
            mapStyle: state.settings.mapStyle,
            mapLayers: state.settings.mapLayers,
            nutrition: state.settings.nutrition,
            zones: state.zones,
            markers: state.markers,
            expectedVersion: opts?.force ? undefined : (activePlanVersion ?? undefined),
          })
          lastSavedFingerprintRef.current = fingerprint
          setActivePlan(updated.id, updated.version, state.track.id)
          setSaveStatus('saved')
          flashSavedNotice()
          setPlans((prev) => [updated, ...prev.filter((p) => p.id !== updated.id)])
          return true
        }
      } catch (err) {
        if (err instanceof PlanConflictError) {
          setSaveStatus('conflict')
          setSaveError(t('Este plan se modificó en otra pestaña o dispositivo.'))
        } else {
          setSaveStatus('error')
          setSaveError(t('No se pudo guardar el plan.'))
        }
        return false
      } finally {
        inFlightRef.current = false
      }
    },
    [
      isConnected,
      state,
      activePlanId,
      activePlanVersion,
      setActivePlan,
      cancelAutosaveTimer,
      flashSavedNotice,
    ],
  )

  const openPlan = useCallback(
    async (id: string, opts?: { discardChanges?: boolean }): Promise<boolean> => {
      cancelAutosaveTimer()
      // If editing a saved plan with pending dirty changes, flush them before switching.
      if (!opts?.discardChanges && activePlanId && activePlanId !== id && saveStatus === 'dirty') {
        const ok = await saveNow()
        if (!ok) return false
      }

      const detail = await fetchPlanById(id)
      const track: Track = {
        id: detail.id,
        name: detail.name,
        source: detail.trackSource,
        sourceRouteId: detail.stravaRouteId ?? undefined,
        points: detail.points,
        totalDistanceMeters: detail.totalDistanceMeters,
        totalElevationGainMeters: detail.totalElevationGainMeters,
        createdAt: detail.createdAt,
      }
      const settings: AppSettings = {
        globalPaceSecPerKm: detail.globalPaceSecPerKm,
        terrainAdjust: detail.terrainAdjust,
        raceDate: detail.raceDate,
        raceTime: detail.raceTime,
        mapStyle: detail.mapStyle,
        mapLayers: { ...DEFAULT_MAP_LAYERS, ...detail.mapLayers },
        nutrition: { ...DEFAULT_NUTRITION, ...detail.nutrition },
      }
      const nextFingerprint = JSON.stringify({
        name: detail.name,
        notes: detail.notes,
        zones: detail.zones,
        markers: detail.markers,
        settings,
      })

      lastSavedFingerprintRef.current = nextFingerprint
      setActivePlan(detail.id, detail.version, track.id)
      setSaveStatus('saved')
      setSaveError(null)
      setDrawerOpen(false)

      dispatch({
        type: 'LOAD_SAVED_PLAN',
        track,
        planName: detail.name,
        planNotes: detail.notes,
        zones: detail.zones,
        markers: detail.markers,
        settings,
      })
      return true
    },
    [dispatch, setActivePlan, cancelAutosaveTimer, activePlanId, saveStatus, saveNow],
  )

  const reloadActivePlan = useCallback(async () => {
    if (!activePlanId) return
    await openPlan(activePlanId, { discardChanges: true })
  }, [activePlanId, openPlan])

  // Auto-save with debounce when editing an already-saved cloud plan.
  const currentFingerprint = useMemo(() => (state.track ? editableFingerprint(state) : null), [state])

  useEffect(() => {
    if (!isConnected || !activePlanId || !state.track || !currentFingerprint) return
    if (currentFingerprint === lastSavedFingerprintRef.current) return
    if (saveStatus === 'conflict') return

    setSaveStatus('dirty')
    if (autosaveTimerRef.current !== undefined) window.clearTimeout(autosaveTimerRef.current)
    autosaveTimerRef.current = window.setTimeout(() => {
      void saveNow()
    }, AUTOSAVE_DEBOUNCE_MS)

    return () => {
      if (autosaveTimerRef.current !== undefined) {
        window.clearTimeout(autosaveTimerRef.current)
        autosaveTimerRef.current = undefined
      }
    }
  }, [isConnected, activePlanId, state.track, currentFingerprint, saveStatus, saveNow])

  const startNewPlan = useCallback(() => {
    cancelAutosaveTimer()
    detachedPlanRef.current = null
    setActivePlan(null, null, null)
    lastSavedFingerprintRef.current = null
    setSaveStatus('idle')
    setSaveError(null)
    setDrawerOpen(false)
    dispatch({ type: 'RESET_FOR_NEW_PLAN' })
  }, [dispatch, setActivePlan, cancelAutosaveTimer])

  const hasUnsavedLocalWork = Boolean(
    state.track && (!activePlanId || saveStatus === 'error' || saveStatus === 'conflict'),
  )

  const duplicateSavedPlan = useCallback(
    async (id: string, openAfter = false) => {
      const copy = await duplicatePlan(id)
      setPlans((prev) => [copy, ...prev])
      if (openAfter) await openPlan(copy.id)
    },
    [openPlan],
  )

  const toggleArchivePlan = useCallback(async (id: string, archived: boolean) => {
    const updated = await updatePlan(id, { archived })
    setPlans((prev) => prev.map((p) => (p.id === updated.id ? updated : p)))
  }, [])

  const removePlan = useCallback(
    async (id: string) => {
      await deletePlan(id)
      setPlans((prev) => prev.filter((p) => p.id !== id))
      if (activePlanId === id) {
        detachedPlanRef.current = null
        setActivePlan(null, null, null)
        lastSavedFingerprintRef.current = null
        setSaveStatus('idle')
      }
    },
    [activePlanId, setActivePlan],
  )

  const value = useMemo(
    () => ({
      plans,
      plansLoading,
      plansError,
      activePlanId,
      activePlanVersion,
      saveStatus,
      recentlySaved,
      saveError,
      hasUnsavedLocalWork,
      drawerOpen,
      setDrawerOpen,
      refreshPlans,
      openPlan,
      reloadActivePlan,
      saveNow,
      startNewPlan,
      duplicateSavedPlan,
      toggleArchivePlan,
      removePlan,
    }),
    [
      plans,
      plansLoading,
      plansError,
      activePlanId,
      activePlanVersion,
      saveStatus,
      recentlySaved,
      saveError,
      hasUnsavedLocalWork,
      drawerOpen,
      refreshPlans,
      openPlan,
      reloadActivePlan,
      saveNow,
      startNewPlan,
      duplicateSavedPlan,
      toggleArchivePlan,
      removePlan,
    ],
  )

  return <PlansContext.Provider value={value}>{children}</PlansContext.Provider>
}
