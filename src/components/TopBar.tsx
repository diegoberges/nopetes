import {
  formatDistance,
  formatElevation,
  formatPace,
  parseDuration,
  parsePaceInput,
  parseTimeOfDay,
} from '../lib/pace'
import { formatClock, paceForTotalTime } from '../lib/plan'
import { usePlan } from '../lib/usePlan'
import { useTrackContext } from '../state/TrackContext'
import { useWeather, type WeatherContextValue } from '../state/WeatherContext'
import { CommitInput } from './CommitInput'
import { StravaAccount } from './StravaAccount'
import { ToolButton } from './ui'

export function TopBar() {
  const { state, dispatch } = useTrackContext()
  const track = state.track
  const globalPace = state.settings.globalPaceSecPerKm

  const { etaAt } = usePlan()
  const totalSeconds = track ? etaAt(track.totalDistanceMeters) : null

  return (
    <header className="flex min-h-14 shrink-0 flex-wrap items-center gap-x-3 gap-y-2 border-b sm:gap-x-6 border-gray-200 bg-white px-4 py-2">
      {/* Below 1400px: title and actions on the first row, the plan figures on the second.
          On a phone the finish time comes first, it's the one number you came for. */}
      <div className="order-1 min-w-0 flex-1 sm:basis-40">
        {track ? (
          // The route's name is the way to change it: the panel opens right under it.
          <h1 className="min-w-0">
            <button
              type="button"
              aria-expanded={state.ui.importPanelOpen}
              aria-haspopup="dialog"
              onClick={() => dispatch({ type: 'SET_IMPORT_PANEL_OPEN', open: !state.ui.importPanelOpen })}
              title="Cambiar o quitar la ruta"
              className={`-mx-2 flex max-w-full items-center gap-1.5 rounded-md px-2 py-1 text-left text-sm font-semibold text-gray-900 hover:bg-gray-100 focus-visible:outline-2 focus-visible:outline-blue-600 ${
                state.ui.importPanelOpen ? 'bg-gray-100' : ''
              }`}
            >
              <span className="truncate">{track.name}</span>
              <svg
                viewBox="0 0 16 16"
                aria-hidden="true"
                className={`h-3.5 w-3.5 shrink-0 text-gray-500 transition-transform ${
                  state.ui.importPanelOpen ? 'rotate-180' : ''
                }`}
              >
                <path
                  d="M4 6l4 4 4-4"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={1.75}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>
          </h1>
        ) : (
          <h1 className="truncate text-sm font-semibold text-gray-900">Run Planification</h1>
        )}
      </div>

      {track && (
        <dl className="order-3 flex w-full flex-wrap items-end gap-x-4 gap-y-2 sm:gap-x-6 min-[1400px]:order-2 min-[1400px]:w-auto">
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
            <dt className="text-[11px] text-gray-500">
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
                invalidMessage="Usa min:seg por km, como 5:30"
                onCommit={(sec) => dispatch({ type: 'SET_GLOBAL_PACE', paceSecPerKm: sec })}
              />
            </dd>
          </div>
          <RaceStartField />
          <TotalTimeField totalSeconds={totalSeconds} />
        </dl>
      )}

      <div className="order-2 flex items-center gap-2 min-[1400px]:order-3">
        {/* Before a route, the one call to action (hidden while its panel is open, so nothing
            asks twice). With a route, it's changed from its name. */}
        {!track && !state.ui.importPanelOpen && (
          <ToolButton
            active
            // On a phone the first steps below carry the same button, right under the steps.
            className="max-sm:hidden"
            aria-expanded={state.ui.importPanelOpen}
            onClick={() => dispatch({ type: 'SET_IMPORT_PANEL_OPEN', open: !state.ui.importPanelOpen })}
          >
            Importar ruta
          </ToolButton>
        )}
        {/* With a route, Strava steps back (hidden on a phone); with the import panel open and no
            route yet, it hides so the panel is the only place asking. */}
        <div
          className={
            track
              ? 'hidden sm:block'
              : `ml-2 border-l border-gray-200 pl-3 ${state.ui.importPanelOpen ? 'hidden' : ''}`
          }
        >
          <StravaAccount />
        </div>
      </div>
    </header>
  )
}

/** The finish time, editable: typing a total sets the target pace that gives it (zones keep
 * their own pace), the same way typing a pace updates the total. */
function TotalTimeField({ totalSeconds }: { totalSeconds: number | null }) {
  const { state, dispatch } = useTrackContext()
  const track = state.track
  if (!track) return null
  const total = track.totalDistanceMeters

  function parse(text: string): number | null | undefined {
    if (text.trim() === '') return null
    const seconds = parseDuration(text, total)
    if (seconds === undefined) return undefined
    return paceForTotalTime(seconds, state.zones, total) ?? undefined
  }

  function invalidMessage(text: string): string {
    const seconds = parseDuration(text, total)
    if (seconds === undefined) return 'Usa h:mm:ss, como 1:45:00'
    return paceForTotalTime(seconds, state.zones, total) === null && state.zones.length > 0
      ? 'Las zonas ya suman más tiempo: ajusta sus ritmos'
      : 'Ese tiempo no es posible'
  }

  return (
    <div className="max-sm:order-first">
      <dt className="text-[11px] text-gray-500">
        <label htmlFor="total-time">Tiempo total</label>
      </dt>
      <dd>
        <CommitInput
          id="total-time"
          sizing="sm"
          title="Escribe el tiempo que quieres hacer y se calcula el ritmo objetivo"
          className="w-28 [&_input]:py-0.5 [&_input]:font-mono [&_input]:text-lg [&_input]:leading-tight [&_input]:font-semibold [&_input]:text-blue-700 [&_input]:tabular-nums"
          placeholder="h:mm:ss"
          value={totalSeconds}
          format={(v) => (v === null ? '' : formatClock(v))}
          parse={parse}
          invalidMessage={invalidMessage}
          onCommit={(pace) => dispatch({ type: 'SET_GLOBAL_PACE', paceSecPerKm: pace })}
        />
      </dd>
    </div>
  )
}

function Stat({
  label,
  value,
  title,
  className = '',
}: {
  label: string
  value: string
  title?: string
  className?: string
}) {
  return (
    <div className={className} title={title}>
      <dt className="text-[11px] text-gray-500">{label}</dt>
      <dd className="font-mono text-sm text-gray-900 tabular-nums">{value}</dd>
    </div>
  )
}

/** Race start: date from the calendar, time typed by hand. Needed to know when you pass
 * each km, and so to look up the expected weather along the route. */
function RaceStartField() {
  const { state, dispatch } = useTrackContext()
  const weather = useWeather()
  const { raceDate, raceTime } = state.settings

  const status = weatherStatusLabel(weather, Boolean(raceDate && !raceTime))

  return (
    <div>
      <dt className="flex items-baseline gap-1.5 text-[11px] text-gray-500">
        <label htmlFor="race-date">Salida</label>
        {status && (
          <span className={status.className} title={status.title}>
            · {status.text}
          </span>
        )}
        {weather.status === 'error' && (
          <button
            type="button"
            onClick={weather.retry}
            title={weather.error ?? undefined}
            className="font-medium text-gray-700 underline underline-offset-2 hover:text-gray-900"
          >
            reintentar
          </button>
        )}
      </dt>
      <dd className="flex gap-1.5">
        <input
          id="race-date"
          type="date"
          aria-label="Fecha de la carrera"
          value={raceDate ?? ''}
          onChange={(e) => dispatch({ type: 'SET_RACE_DATE', raceDate: e.target.value || null })}
          className="w-34 rounded-lg border border-gray-300 bg-gray-50 px-2 py-1 text-xs text-gray-900 tabular-nums focus:border-blue-500 focus:ring-blue-500"
        />
        <CommitInput
          sizing="sm"
          aria-label="Hora de salida (HH:MM)"
          inputMode="numeric"
          placeholder="08:30"
          className="w-[4.75rem] sm:w-16 [&_input]:py-1 [&_input]:font-mono [&_input]:tabular-nums"
          value={raceTime}
          format={(v) => v ?? ''}
          parse={(text) => (text.trim() === '' ? null : parseTimeOfDay(text))}
          invalidMessage="Usa HH:MM, como 08:30"
          onCommit={(time) => dispatch({ type: 'SET_RACE_TIME', raceTime: time })}
        />
      </dd>
    </div>
  )
}

interface StatusLabel {
  text: string
  title?: string
  className: string
}

/** Short note next to "Salida" telling where the weather numbers come from (or why not). */
function weatherStatusLabel(weather: WeatherContextValue, missingTime: boolean): StatusLabel | null {
  if (weather.status === 'loading') return { text: 'cargando tiempo…', className: 'text-gray-500' }
  if (weather.status === 'error') {
    return { text: 'sin tiempo', title: weather.error ?? undefined, className: 'text-red-700' }
  }
  if (weather.status === 'ready' && weather.data) {
    const { source, years = [] } = weather.data
    if (source === 'forecast') {
      return {
        text: 'previsión',
        title: 'Previsión de Open-Meteo',
        className: 'text-green-600',
      }
    }
    if (source === 'archive') {
      return {
        text: 'tiempo real',
        title: 'Tiempo registrado ese día (Open-Meteo)',
        className: 'text-gray-500',
      }
    }
    return {
      text: `media ${Math.min(...years)}–${Math.max(...years)}`,
      title: 'Aún no hay previsión para esa fecha: estimación con la media del mismo día en años anteriores',
      className: 'text-amber-600',
    }
  }
  if (missingTime) return { text: 'falta la hora', className: 'text-amber-700' }
  return null
}
