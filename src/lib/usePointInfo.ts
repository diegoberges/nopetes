import { findNearestIndexByDistance } from './geo'
import { bearingAt, relativeWind, weatherAtDistance, type RelativeWind, type WeatherAt } from './weather'
import { useTrackContext } from '../state/TrackContext'
import { clockAt } from './timeFormat'
import { usePlan } from './usePlan'
import { raceStartOf } from '../state/trackReducer'
import { useWeather } from '../state/WeatherContext'

export interface PointInfo {
  distance: number
  elevation: number
  /** Seconds from the start, null without a pace for some stretch. */
  eta: number | null
  pace: number | null
  /** Local wall time of passage, "HH:MM", when the race start is set. */
  clock: string | null
  weather: (WeatherAt & { relative: RelativeWind | null }) | null
}

/** Everything the plan knows about one point of the route: where, how high, when you pass and
 * (with a race start) the expected weather and how the wind hits you there. */
export function usePointInfo(distance: number | null): PointInfo | null {
  const { state } = useTrackContext()
  const weather = useWeather()
  const plan = usePlan()
  const track = state.track
  if (!track || distance === null) return null

  const { settings } = state
  const eta = plan.etaAt(distance)
  const point = track.points[findNearestIndexByDistance(track.points, distance)]

  let clock: string | null = null
  let w: PointInfo['weather'] = null
  const raceStart = raceStartOf(settings)
  if (raceStart && eta !== null) {
    clock = clockAt(raceStart, eta)
    const at = weather.data ? weatherAtDistance(weather.data, distance, raceStart, eta) : null
    if (at) {
      const bearing = bearingAt(track.points, distance)
      w = { ...at, relative: bearing === null ? null : relativeWind(at.windFrom, bearing) }
    }
  }

  return {
    distance,
    elevation: point.ele,
    eta,
    pace: plan.paceAt(distance),
    clock,
    weather: w,
  }
}
