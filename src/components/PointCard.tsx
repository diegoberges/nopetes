import { formatElevation, formatKmShort, formatPaceUnit } from '../lib/pace'
import { formatClock } from '../lib/plan'
import type { PointInfo } from '../lib/usePointInfo'
import { useTrackContext } from '../state/TrackContext'
import { raceStartOf } from '../state/trackReducer'
import { useWeather, type WeatherStatus } from '../state/WeatherContext'
import { WindArrow } from './WeatherBits'
import { RELATIVE_WIND_COLOR, isCalm, windWord, windText } from './weatherLabels'
import { t } from '../i18n'

/** Compact card shown on the map while hovering the route. */
export function PointCard({ info }: Readonly<{ info: PointInfo }>) {
  const { state } = useTrackContext()
  const weather = useWeather()
  const w = info.weather

  return (
    <div className="min-w-44 space-y-1.5 font-sans text-xs text-gray-700">
      <div className="flex items-baseline justify-between gap-3">
        <span className="label-caps text-sm text-ink">km {formatKmShort(info.distance)}</span>
        <span className="text-gray-500">{formatElevation(info.elevation)}</span>
      </div>
      <div className="grid grid-cols-2 gap-x-3 font-mono tabular-nums">
        <span className="font-sans text-gray-500">{t('Tiempo')}</span>
        <span className="text-right">{info.eta !== null ? formatClock(info.eta) : '—'}</span>
        {info.clock && (
          <>
            <span className="font-sans text-gray-500">{t('Hora')}</span>
            <span className="text-right">{info.clock}</span>
          </>
        )}
        <span className="font-sans text-gray-500">{t('Ritmo aquí')}</span>
        <span className="text-right">{info.pace !== null ? formatPaceUnit(info.pace) : '—'}</span>
      </div>
      {w ? (
        <div className="space-y-1 border-t border-gray-100 pt-1.5">
          <div className="flex items-center justify-between gap-3">
            <span>
              <span className="text-gray-500">{t('temp')}</span>{' '}
              <span className="font-mono tabular-nums">{Math.round(w.temperature)}°C</span>
            </span>
            <span>
              <span className="text-gray-500">{t('hum')}</span>{' '}
              <span className="font-mono tabular-nums">{Math.round(w.humidity)}%</span>
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <WindArrow from={w.windFrom} />
            <span className="font-mono tabular-nums">{windText(w.windSpeed, w.windFrom)}</span>
            {windWord(w.relative, w.windSpeed) && (
              <span
                className={`ml-auto font-medium ${w.relative && !isCalm(w.windSpeed) ? RELATIVE_WIND_COLOR[w.relative] : 'text-gray-600'}`}
              >
                {windWord(w.relative, w.windSpeed)}
              </span>
            )}
          </div>
        </div>
      ) : (
        <p className="border-t border-gray-100 pt-1.5 text-[11px] text-gray-500">
          {missingWeatherReason(Boolean(raceStartOf(state.settings)), info.eta !== null, weather.status)}
        </p>
      )}
    </div>
  )
}

/** Why the card has no weather to show, in order of what the user should fix first. */
function missingWeatherReason(hasRaceStart: boolean, hasEta: boolean, status: WeatherStatus): string {
  if (!hasRaceStart) return t('Indica fecha y hora de salida para ver el tiempo')
  if (!hasEta) return t('Indica un ritmo para estimar el tiempo')
  if (status === 'loading') return t('Cargando tiempo…')
  if (status === 'error') return t('Tiempo no disponible')
  return t('Sin datos para esta hora')
}
