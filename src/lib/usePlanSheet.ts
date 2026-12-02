import { useMemo } from 'react'
import { raceStartOf } from '../state/trackReducer'
import { useTrackContext } from '../state/TrackContext'
import { useWeather } from '../state/WeatherContext'
import { buildPlanRows, type PlanRow } from './planSheet'
import { useIntakes } from './useIntakes'
import { usePlan } from './usePlan'
import { usePois } from './usePois'
import { bearingAt, relativeWind, weatherAtDistance, type RelativeWind, type WeatherAt } from './weather'

export type RowWeather = (WeatherAt & { relative: RelativeWind | null }) | null

export interface PlanSheetRow extends PlanRow {
  weather: RowWeather
}

export interface PlanSheet {
  rows: PlanSheetRow[]
  raceStart: string | null
  /** True when weather is expected for the rows (race start set and data loading or ready). */
  showWeather: boolean
  weatherLoading: boolean
  /** Some stretch has no pace, so passage times can't be computed. */
  untimed: boolean
}

/** The plan as rows for the sheet, print views and text export: one per feed, zone boundary,
 * carbohydrate take and split, with passage time, leg pace, climb and the expected weather there.
 * `withWaterSources` adds OpenStreetMap water near the route as its own rows. Only the screen
 * sheet asks for them: what you print, copy or send to the watch is what you planned, and a
 * fountain joins it once you add it as a drink. */
export function usePlanSheet(
  splitEveryMeters: number,
  { withWaterSources = false }: { withWaterSources?: boolean } = {},
): PlanSheet | null {
  const { state } = useTrackContext()
  const weather = useWeather()
  const plan = usePlan()
  const intakes = useIntakes()
  const { track, zones, markers, settings } = state
  const raceStart = raceStartOf(settings)
  const { pois } = usePois()
  const waterSources = useMemo(
    () => (withWaterSources ? pois.filter((p) => p.kind === 'water') : []),
    [pois, withWaterSources],
  )

  return useMemo(() => {
    if (!track) return null
    const base = buildPlanRows({
      points: track.points,
      total: track.totalDistanceMeters,
      zones,
      markers,
      etaAt: plan.etaAt,
      waterSources,
      intakes,
      splitEveryMeters,
    })
    const rows = base.map((row): PlanSheetRow => {
      let w: RowWeather = null
      if (raceStart && row.eta !== null && weather.data) {
        const at = weatherAtDistance(weather.data, row.distance, raceStart, row.eta)
        if (at) {
          const bearing = bearingAt(track.points, row.distance)
          w = { ...at, relative: bearing === null ? null : relativeWind(at.windFrom, bearing) }
        }
      }
      return { ...row, weather: w }
    })
    return {
      rows,
      raceStart,
      showWeather: Boolean(raceStart) && (weather.status === 'ready' || weather.status === 'loading'),
      weatherLoading: weather.status === 'loading',
      untimed: rows.some((r) => r.eta === null),
    }
  }, [
    track,
    zones,
    markers,
    waterSources,
    intakes,
    plan.etaAt,
    splitEveryMeters,
    raceStart,
    weather.data,
    weather.status,
  ])
}
