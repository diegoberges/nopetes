import { createContext, useContext } from 'react'
import type { PlanSummary } from '../lib/plansApi'

export type SaveStatus = 'idle' | 'dirty' | 'saving' | 'saved' | 'conflict' | 'error'

export interface PlansContextValue {
  plans: PlanSummary[]
  plansLoading: boolean
  plansError: string | null
  activePlanId: string | null
  activePlanVersion: number | null
  saveStatus: SaveStatus
  /** True briefly (~2s) right after a save finishes so the UI can show a transient "Guardado" notice. */
  recentlySaved: boolean
  saveError: string | null
  /** True when the current track has work that isn't safely synced to Supabase yet
   * (either an unsaved local draft, or a saved plan whose latest sync failed/conflicted). */
  hasUnsavedLocalWork: boolean
  drawerOpen: boolean
  setDrawerOpen: (open: boolean) => void
  refreshPlans: () => Promise<void>
  openPlan: (id: string, opts?: { discardChanges?: boolean }) => Promise<boolean>
  reloadActivePlan: () => Promise<void>
  saveNow: (opts?: { force?: boolean }) => Promise<boolean>
  startNewPlan: () => void
  duplicateSavedPlan: (id: string, openAfter?: boolean) => Promise<void>
  toggleArchivePlan: (id: string, archived: boolean) => Promise<void>
  removePlan: (id: string) => Promise<void>
}

export const PlansContext = createContext<PlansContextValue | null>(null)

export function usePlans(): PlansContextValue {
  const ctx = useContext(PlansContext)
  if (!ctx) throw new Error('usePlans must be used within a PlansProvider')
  return ctx
}
