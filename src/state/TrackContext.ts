import { createContext, useContext } from 'react'
import type { Action } from './trackReducer'
import type { AppState } from '../types/track'

export interface TrackContextValue {
  state: AppState
  dispatch: React.Dispatch<Action>
}

export const TrackContext = createContext<TrackContextValue | null>(null)

export function useTrackContext(): TrackContextValue {
  const ctx = useContext(TrackContext)
  if (!ctx) throw new Error('useTrackContext must be used within a TrackProvider')
  return ctx
}
