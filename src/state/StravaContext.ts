import { createContext, useContext } from 'react'
import type { StravaAthlete } from '../lib/strava'

export type StravaStatus = 'disconnected' | 'loading' | 'connected'

export interface StravaContextValue {
  status: StravaStatus
  athlete: StravaAthlete | null
  /** Set when the OAuth redirect came back with an error. */
  oauthError: string | null
  /** Starts the OAuth flow (full-page redirect to Strava). */
  connect: () => void
  disconnect: () => Promise<void>
  /** Call when an API request reports the session is gone (401). */
  markDisconnected: () => void
}

export const StravaContext = createContext<StravaContextValue | null>(null)

export function useStrava(): StravaContextValue {
  const ctx = useContext(StravaContext)
  if (!ctx) throw new Error('useStrava must be used within a StravaProvider')
  return ctx
}
