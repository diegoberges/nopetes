import { useMemo } from 'react'
import { useTrackContext } from '../state/TrackContext'
import { intakesAlong, type Intake } from './nutrition'
import { usePlan } from './usePlan'

/** The carbohydrate takes of the current plan, placed on the route by its clock (empty without
 * a strategy or a target pace). */
export function useIntakes(): Intake[] {
  const { state } = useTrackContext()
  const plan = usePlan()
  const { track } = state
  const nutrition = state.settings.nutrition
  return useMemo(() => {
    if (!track) return []
    return intakesAlong(nutrition, plan.etaAt(track.totalDistanceMeters), plan.distanceAt)
  }, [track, nutrition, plan])
}
