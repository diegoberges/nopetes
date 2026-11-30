import { formatDistance, formatElevation, formatPace, parsePaceInput } from '../lib/pace'
import { elapsedSecondsAt, formatClock } from '../lib/plan'
import { useTrackContext } from '../state/TrackContext'
import { useWeather } from '../state/WeatherContext'
import { CommitInput } from './CommitInput'
import { StravaAccount } from './StravaAccount'
import { ToolButton } from './ui'

export function TopBar() {
  const { state, dispatch } = useTrackContext()
  const track = state.track
  const globalPace = state.settings.globalPaceSecPerKm

  const totalSeconds = track ? elapsedSecondsAt(track.totalDistanceMeters, state.zones, globalPace) : null
  const averagePace =
    track && totalSeconds !== null ? totalSeconds / (track.totalDistanceMeters / 1000) : null

  function handleClear() {
    if (window.confirm('¿Seguro que quieres quitar la ruta actual y empezar de nuevo?')) {
      dispatch({ type: 'CLEAR_TRACK' })
    }
  }

  return (
    <header className="flex min-h-14 shrink-0 flex-wrap items-center gap-x-6 gap-y-2 border-b border-gray-200 bg-white px-4 py-2 dark:border-gray-800 dark:bg-gray-900">
      <div className="min-w-0 flex-1 basis-40">
        <p className="text-[11px] font-semibold tracking-wider text-blue-600 uppercase dark:text-blue-400">
          Run Planification
        </p>
        <h1 className="truncate text-sm font-semibold text-gray-900 dark:text-white">
          {track ? track.name : 'Sin ruta'}
        </h1>
      </div>

      {track && (
        <dl className="flex items-center gap-6">
          <Stat
            label="Distancia"
            value={formatDistance(track.totalDistanceMeters)}
            className="hidden md:block"
          />
          <Stat
            label="Desnivel +"
            value={formatElevation(track.totalElevationGainMeters)}
            className="hidden md:block"
          />
          <div>
            <dt className="text-[11px] text-gray-500 dark:text-gray-400">
              <label htmlFor="global-pace">Ritmo objetivo</label>
            </dt>
            <dd>
              <CommitInput
                id="global-pace"
                sizing="sm"
                className="w-20 [&_input]:py-1 [&_input]:font-mono [&_input]:tabular-nums"
                placeholder="5:30"
                value={globalPace}
                format={(v) => (v === null ? '' : formatPace(v))}
                parse={(text) => (text.trim() === '' ? null : parsePaceInput(text))}
                onCommit={(sec) => dispatch({ type: 'SET_GLOBAL_PACE', paceSecPerKm: sec })}
              />
            </dd>
          </div>
          <RaceStartField />
          <Stat
            label="Tiempo estimado"
            value={totalSeconds !== null ? formatClock(totalSeconds) : '—'}
            title={totalSeconds === null ? 'Indica un ritmo objetivo' : undefined}
            emphasis
          />
          <Stat
            label="Ritmo medio"
            value={averagePace !== null ? `${formatPace(averagePace)}/km` : '—'}
            className="hidden lg:block"
          />
        </dl>
      )}

      <div className="flex items-center gap-2">
        <ToolButton
          active={!track || state.ui.importPanelOpen}
          aria-expanded={state.ui.importPanelOpen}
          onClick={() => dispatch({ type: 'SET_IMPORT_PANEL_OPEN', open: !state.ui.importPanelOpen })}
        >
          Importar ruta
        </ToolButton>
        {track && (
          <ToolButton onClick={handleClear} title="Quitar la ruta y empezar de nuevo">
            Limpiar
          </ToolButton>
        )}
        <div className="ml-2 border-l border-gray-200 pl-3 dark:border-gray-700">
          <StravaAccount />
        </div>
      </div>
    </header>
  )
}

function Stat({
  label,
  value,
  title,
  emphasis,
  className = '',
}: {
  label: string
  value: string
  title?: string
  emphasis?: boolean
  className?: string
}) {
  return (
    <div className={className} title={title}>
      <dt className="text-[11px] text-gray-500 dark:text-gray-400">{label}</dt>
      <dd
        className={`font-mono tabular-nums ${
          emphasis
            ? 'text-lg leading-tight font-semibold text-blue-700 dark:text-blue-400'
            : 'text-sm text-gray-900 dark:text-gray-100'
        }`}
      >
        {value}
      </dd>
    </div>
  )
}

/** Race start (local date + time). Needed to know when you pass each km, and so to look up
 * the expected weather along the route. */
function RaceStartField() {
  const { state, dispatch } = useTrackContext()
  const weather = useWeather()
  const raceStart = state.settings.raceStart

  const status =
    weather.status === 'loading'
      ? { text: 'cargando tiempo…', title: undefined, className: 'text-gray-400' }
      : weather.status === 'error'
        ? { text: 'sin tiempo', title: weather.error ?? undefined, className: 'text-red-500' }
        : weather.status === 'ready' && weather.data
          ? weather.data.source === 'forecast'
            ? {
                text: 'previsión',
                title: 'Previsión de Open-Meteo',
                className: 'text-green-600 dark:text-green-400',
              }
            : weather.data.source === 'archive'
              ? {
                  text: 'tiempo real',
                  title: 'Tiempo registrado ese día (Open-Meteo)',
                  className: 'text-gray-500',
                }
              : {
                  text: `media ${Math.min(...(weather.data.years ?? []))}–${Math.max(...(weather.data.years ?? []))}`,
                  title:
                    'Aún no hay previsión para esa fecha: estimación con la media del mismo día en años anteriores',
                  className: 'text-amber-600 dark:text-amber-400',
                }
          : null

  return (
    <div>
      <dt className="flex items-baseline gap-1.5 text-[11px] text-gray-500 dark:text-gray-400">
        <label htmlFor="race-start">Salida</label>
        {status && (
          <span className={status.className} title={status.title}>
            · {status.text}
          </span>
        )}
      </dt>
      <dd>
        <input
          id="race-start"
          type="datetime-local"
          value={raceStart ?? ''}
          onChange={(e) => dispatch({ type: 'SET_RACE_START', raceStart: e.target.value || null })}
          className="w-44 rounded-md border border-gray-300 bg-gray-50 px-2 py-1 font-mono text-xs text-gray-900 tabular-nums focus:border-blue-500 focus:ring-blue-500 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
        />
      </dd>
    </div>
  )
}
