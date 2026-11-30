import { useMemo } from 'react'
import { interpolateAtDistance } from './geo'
import { elapsedSecondsAt } from './plan'
import { bearingAt, localToMinutes, relativeWind, weatherAtTime, type RelativeWind } from './weather'
import { useTrackContext } from '../state/TrackContext'
import { raceStartOf } from '../state/trackReducer'
import { useWeather } from '../state/WeatherContext'

export interface WindPoint {
  distance: number
  lat: number
  lon: number
  windFrom: number
  windSpeed: number
  temperature: number
  relative: RelativeWind | null
  /** Seconds from the start when the runner passes here. */
  eta: number
}

/** Wind at every weather sample along the route (one per km), looked up at the moment the
 * runner is expected to pass there according to the pace plan. Empty until there is a race
 * start, a pace for the whole route and weather data. */
export function useWindAlongRoute(): WindPoint[] {
  const { state } = useTrackContext()
  const weather = useWeather()
  const track = state.track
  const raceStart = raceStartOf(state.settings)
  const { zones } = state
  const pace = state.settings.globalPaceSecPerKm

  return useMemo(() => {
    if (!track || !raceStart || !weather.data) return []
    const start = localToMinutes(raceStart)
    const out: WindPoint[] = []
    for (const sample of weather.data.samples) {
      const eta = elapsedSecondsAt(sample.distance, zones, pace)
      if (eta === null) continue
      const at = weatherAtTime(sample.series, start + eta / 60)
      const pos = interpolateAtDistance(track.points, sample.distance)
      if (!at || !pos) continue
      const bearing = bearingAt(track.points, sample.distance)
      out.push({
        distance: sample.distance,
        lat: pos.lat,
        lon: pos.lon,
        windFrom: at.windFrom,
        windSpeed: at.windSpeed,
        temperature: at.temperature,
        relative: bearing === null ? null : relativeWind(at.windFrom, bearing),
        eta,
      })
    }
    return out
  }, [track, raceStart, weather.data, zones, pace])
}
