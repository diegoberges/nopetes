import { formatElevation, formatPace } from '../lib/pace'
import { formatClock } from '../lib/plan'
import type { PointInfo } from '../lib/usePointInfo'
import { useTrackContext } from '../state/TrackContext'
import { raceStartOf } from '../state/trackReducer'
import { useWeather } from '../state/WeatherContext'
import { WindArrow } from './WeatherBits'
import { RELATIVE_WIND_COLOR, RELATIVE_WIND_LABEL, windText } from './weatherLabels'

/** Compact card shown on the map while hovering the route. */
export function PointCard({ info }: { info: PointInfo }) {
  const { state } = useTrackContext()
  const weather = useWeather()
  const w = info.weather

  return (
    <div className="min-w-44 space-y-1.5 font-sans text-xs text-gray-700">
      <div className="flex items-baseline justify-between gap-3">
        <span className="text-sm font-semibold text-gray-900">km {(info.distance / 1000).toFixed(1)}</span>
        <span className="text-gray-500">{formatElevation(info.elevation)}</span>
      </div>
      <div className="grid grid-cols-2 gap-x-3 font-mono tabular-nums">
        <span className="font-sans text-gray-500">Paso</span>
        <span className="text-right">
          {info.eta !== null ? formatClock(info.eta) : '—'}
          {info.clock && <span className="text-gray-400"> ({info.clock})</span>}
        </span>
        <span className="font-sans text-gray-500">Ritmo</span>
        <span className="text-right">{info.pace !== null ? `${formatPace(info.pace)}/km` : '—'}</span>
      </div>
      {w ? (
        <div className="space-y-1 border-t border-gray-100 pt-1.5">
          <div className="flex items-center justify-between gap-3">
            <span>🌡 {Math.round(w.temperature)}°C</span>
            <span>💧 {Math.round(w.humidity)}%</span>
          </div>
          <div className="flex items-center gap-1.5">
            <WindArrow from={w.windFrom} />
            <span className="font-mono tabular-nums">{windText(w.windSpeed, w.windFrom)}</span>
            {w.relative && (
              <span className={`ml-auto font-medium ${RELATIVE_WIND_COLOR[w.relative]}`}>
                {RELATIVE_WIND_LABEL[w.relative]}
              </span>
            )}
          </div>
        </div>
      ) : (
        <p className="border-t border-gray-100 pt-1.5 text-[11px] text-gray-400">
          {!raceStartOf(state.settings)
            ? 'Indica fecha y hora de salida para ver el tiempo'
            : info.eta === null
              ? 'Indica un ritmo para estimar el tiempo'
              : weather.status === 'loading'
                ? 'Cargando tiempo…'
                : weather.status === 'error'
                  ? 'Tiempo no disponible'
                  : 'Sin datos para esta hora'}
        </p>
      )}
    </div>
  )
}
