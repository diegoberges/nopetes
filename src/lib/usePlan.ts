import { useMemo } from 'react'
import { distanceAtElapsed, elapsedSecondsAt, paceAtDistance } from './plan'
import { buildEffortProfile, type EffortProfile } from './terrain'
import { useTrackContext } from '../state/TrackContext'

export interface PlanTiming {
  /** Terrain profile in use (undefined when terrain adjustment is off or there's no track). */
  effort: EffortProfile | undefined
  /** Seconds from the start to reach a distance, or null if the plan can't be timed. */
  etaAt: (distance: number) => number | null
  /** Expected pace (sec/km) at a distance. */
  paceAt: (distance: number) => number | null
  /** Distance reached after some seconds. */
  distanceAt: (seconds: number) => number | null
}

/** The race plan's timing for the current track: zones + target pace, spread by terrain when
 * "Ajustar ritmo al desnivel" is on. Every view that shows passage times goes through here. */
export function usePlan(): PlanTiming {
  const { state } = useTrackContext()
  const { track, zones } = state
  const { globalPaceSecPerKm: pace, terrainAdjust } = state.settings

  const effort = useMemo(
    () => (track && terrainAdjust ? buildEffortProfile(track.points) : undefined),
    [track, terrainAdjust],
  )

  return useMemo(() => {
    const etaAt = (d: number) => elapsedSecondsAt(d, zones, pace, effort)
    return {
      effort,
      etaAt,
      paceAt: (d: number) => paceAtDistance(d, zones, pace, effort),
      distanceAt: (seconds: number) =>
        track ? distanceAtElapsed(seconds, track.totalDistanceMeters, etaAt) : null,
    }
  }, [track, zones, pace, effort])
}
