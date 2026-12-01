import { formatClock } from '../lib/plan'
import { formatClimb, formatRowKm, passageText, waterSourceParts, type PlanMilestone } from '../lib/planSheet'
import { usePlanSheet, type RowWeather } from '../lib/usePlanSheet'
import { comparePace, formatPace, PACE_COMPARISON_COLORS } from '../lib/pace'
import { useTrackContext } from '../state/TrackContext'
import type { Selection } from '../types/track'
import { FEED_MARKER_STYLE } from './feedMarkers'
import { FeedIcon, WaterSourceIcon } from './icons'
import { WindArrow } from './WeatherBits'
import { RELATIVE_WIND_COLOR, RELATIVE_WIND_LABEL } from './weatherLabels'

/** Earth ink for climb and slate for descent: the grade colours, dark enough for text. */
export const CLIMB_INK = '#b42318'
export const DESCENT_INK = '#2f6db3'

/** The plan as a table, in the timeline band's "Plan" tab: one row per feed, zone boundary and
 * 5 km split. Hovering a row moves the crosshair on the map; clicking a zone or feed row
 * selects it for the inspector. */
export function PlanSheetTable({ split }: Readonly<{ split: number }>) {
  const sheet = usePlanSheet(split, { withWaterSources: true })
  const { state, dispatch } = useTrackContext()
  if (!sheet) return null

  const { rows, raceStart, showWeather, weatherLoading, untimed } = sheet
  const hover = state.hoverDistanceMeters
  const selection = state.ui.selection
  const hasPlanItems = state.zones.length > 0 || state.markers.length > 0
  const globalPace = state.settings.globalPaceSecPerKm

  // The leg the hovered point falls in (between the previous row and this one).
  const hoverIndex = hover === null ? -1 : rows.findIndex((r, i) => i > 0 && hover <= r.distance)

  return (
    <div className="min-h-0 flex-1 overflow-auto">
      {(untimed || !hasPlanItems) && (
        <p className="px-4 pt-2 text-xs text-gray-600">
          {untimed
            ? 'Pon un ritmo objetivo o un tiempo total arriba para ver las horas de paso y poder exportar a Garmin.'
            : 'Añade zonas de ritmo y avituallamientos desde la pestaña Perfil: aparecerán aquí con su hora de paso.'}
        </p>
      )}
      <table className="w-full max-w-6xl border-separate border-spacing-0 text-xs">
        <caption className="sr-only">
          Plan de carrera por puntos. Las filas con una zona o un avituallamiento se abren con Intro para
          editarlas.
        </caption>
        <thead className="sticky top-0 z-10 bg-white text-left text-[11px] text-gray-500">
          <tr>
            <Th className="w-12 pl-4 text-right sm:w-16">km</Th>
            <Th className="w-14 text-right sm:w-20">{raceStart ? 'Hora' : 'Tiempo'}</Th>
            {/* What the row is comes right after when you get there; the figures follow. */}
            <Th className="pl-4 sm:w-72 sm:pl-6">Hito</Th>
            {raceStart && <Th className="hidden w-20 text-right sm:table-cell">Acumulado</Th>}
            <Th className="hidden w-20 text-right sm:table-cell" title="Ritmo medio desde la fila anterior">
              Ritmo tramo
            </Th>
            <Th
              className="w-24 pr-4 text-right sm:w-28"
              title="Desnivel positivo y negativo desde la fila anterior"
            >
              Desnivel tramo
            </Th>
            {showWeather && (
              <Th
                className="hidden pr-4 pl-6 sm:table-cell"
                title="Temperatura, humedad y viento previstos a tu paso"
              >
                Meteo
              </Th>
            )}
          </tr>
        </thead>
        <tbody className="font-mono tabular-nums">
          {rows.map((row, i) => {
            const target = selectableOf(row.milestones)
            const selected = Boolean(target && selection && target.id === selection.id)
            // A row that only marks nearby water isn't part of the plan: it reads quieter.
            const waterOnly =
              row.milestones.length > 0 && row.milestones.every((m) => m.kind === 'water-source')
            return (
              <tr
                key={`${row.distance}-${i}`}
                tabIndex={target ? 0 : undefined}
                aria-current={selected ? 'true' : undefined}
                onMouseEnter={() => dispatch({ type: 'SET_HOVER_DISTANCE', distanceMeters: row.distance })}
                onMouseLeave={() => dispatch({ type: 'SET_HOVER_DISTANCE', distanceMeters: null })}
                onClick={target ? () => dispatch({ type: 'SELECT', selection: target }) : undefined}
                onKeyDown={
                  target
                    ? (e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault()
                          dispatch({ type: 'SELECT', selection: target })
                          focusInspector()
                        }
                      }
                    : undefined
                }
                className={`${target ? 'cursor-pointer' : ''} ${
                  waterOnly ? '[&_td]:py-1 [&_td]:!font-normal [&_td]:!text-gray-500' : ''
                } outline-none focus-visible:bg-blue-50 ${
                  selected ? 'bg-blue-50' : i === hoverIndex ? 'bg-gray-50' : 'hover:bg-gray-50'
                }`}
              >
                <Td className="pl-4 text-right text-gray-600">{formatRowKm(row.distance)}</Td>
                <Td className="text-right font-semibold text-gray-900">{passageText(row.eta, raceStart)}</Td>
                <Td wrap className="min-w-28 pl-4 font-sans sm:pl-6">
                  <Milestones milestones={row.milestones} globalPace={globalPace} />
                </Td>
                {raceStart && (
                  <Td className="hidden text-right text-gray-600 sm:table-cell">
                    {row.eta === null ? '—' : formatClock(row.eta)}
                  </Td>
                )}
                <Td className="hidden text-right text-gray-700 sm:table-cell">
                  {row.legPace === null ? '' : formatPace(row.legPace)}
                </Td>
                <Td className="pr-4 text-right">
                  <Climb gain={row.gain} loss={row.loss} />
                </Td>
                {showWeather && (
                  <Td className="hidden pr-4 pl-6 sm:table-cell">
                    <WeatherCell weather={row.weather} loading={weatherLoading} />
                  </Td>
                )}
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

function Th({
  className = '',
  children,
  title,
}: {
  className?: string
  children: React.ReactNode
  title?: string
}) {
  return (
    <th
      scope="col"
      title={title}
      className={`border-b border-gray-200 px-2 py-1.5 font-normal whitespace-nowrap ${className}`}
    >
      {children}
    </th>
  )
}

function Td({
  className = '',
  wrap = false,
  children,
}: {
  className?: string
  wrap?: boolean
  children: React.ReactNode
}) {
  return (
    <td className={`border-b border-gray-100 px-2 py-1.5 ${wrap ? '' : 'whitespace-nowrap'} ${className}`}>
      {children}
    </td>
  )
}

export function Climb({ gain, loss }: Readonly<{ gain: number; loss: number }>) {
  const g = Math.round(gain)
  const l = Math.round(loss)
  if (g === 0 && l === 0) return null
  return (
    <span className="inline-flex gap-2" aria-label={formatClimb(gain, loss)}>
      {g > 0 && <span style={{ color: CLIMB_INK }}>+{g}</span>}
      {l > 0 && <span style={{ color: DESCENT_INK }}>−{l}</span>}
    </span>
  )
}

function WeatherCell({ weather, loading }: Readonly<{ weather: RowWeather; loading: boolean }>) {
  if (!weather) return <span className="text-gray-500">{loading ? '…' : '—'}</span>
  return (
    <span className="inline-flex items-center gap-2 text-gray-700">
      <span>{Math.round(weather.temperature)}°</span>
      <span title="Humedad relativa">{Math.round(weather.humidity)} %</span>
      <span className="inline-flex items-center gap-1">
        <WindArrow from={weather.windFrom} className="h-3 w-3 text-gray-500" />
        {Math.round(weather.windSpeed)} km/h
      </span>
      {weather.relative && (
        <span className={`font-sans ${RELATIVE_WIND_COLOR[weather.relative]}`}>
          {RELATIVE_WIND_LABEL[weather.relative]}
        </span>
      )}
    </span>
  )
}

function Milestones({
  milestones,
  globalPace,
}: Readonly<{ milestones: PlanMilestone[]; globalPace: number | null }>) {
  if (milestones.length === 0) return null
  return (
    <ul className="flex flex-wrap items-center gap-x-4 gap-y-0.5">
      {milestones.map((m) => (
        <li key={milestoneKey(m)} className="flex items-center gap-1.5">
          <MilestoneMark milestone={m} globalPace={globalPace} />
          <MilestoneLabel milestone={m} />
        </li>
      ))}
    </ul>
  )
}

function MilestoneMark({
  milestone: m,
  globalPace,
}: Readonly<{ milestone: PlanMilestone; globalPace: number | null }>) {
  if (m.kind === 'feed') {
    return (
      <span style={{ color: FEED_MARKER_STYLE[m.feedType].ink }}>
        <FeedIcon type={m.feedType} className="h-3 w-3" />
      </span>
    )
  }
  if (m.kind === 'zone-start') {
    const c = PACE_COMPARISON_COLORS[comparePace(m.pace, globalPace)]
    return (
      <span className="h-2.5 w-2.5 rounded-sm border" style={{ background: c.fill, borderColor: c.border }} />
    )
  }
  if (m.kind === 'zone-end') {
    return <span className="h-2.5 w-2.5 rounded-sm border border-dashed border-gray-400" />
  }
  if (m.kind === 'water-source') {
    return <WaterSourceIcon className="h-3 w-3 shrink-0 text-sky-700" />
  }
  return <span className="h-2 w-2 rounded-full bg-gray-900" />
}

function MilestoneLabel({ milestone: m }: Readonly<{ milestone: PlanMilestone }>) {
  switch (m.kind) {
    case 'start':
      return <span className="font-semibold text-gray-900">Salida</span>
    case 'finish':
      return <span className="font-semibold text-gray-900">Meta</span>
    case 'zone-end':
      return <span className="text-gray-600">Fin de zona</span>
    case 'feed':
      return (
        <span className="text-gray-900">
          {FEED_MARKER_STYLE[m.feedType].label}
          {m.note && <span className="text-gray-500"> · {m.note}</span>}
        </span>
      )
    case 'zone-start':
      return (
        <span className="text-gray-900">
          Zona <span className="font-mono tabular-nums">{formatPace(m.pace)}</span>
          {m.note && <span className="text-gray-500"> · {m.note}</span>}
        </span>
      )
    case 'water-source': {
      const { name, where } = waterSourceParts(m)
      return (
        <span className="text-[11px] text-gray-500">
          {name}
          {where && <span className="whitespace-nowrap"> {where}</span>}
        </span>
      )
    }
  }
}

/** After opening an item from the keyboard, move focus into its inspector panel. */
function focusInspector() {
  requestAnimationFrame(() => {
    document.querySelector<HTMLElement>('[data-inspector] input, [data-inspector] button')?.focus()
  })
}

function milestoneKey(m: PlanMilestone): string {
  return 'id' in m ? `${m.kind}-${m.id}` : m.kind
}

/** The zone or feed a click on this row should open (first one, if several). */
function selectableOf(milestones: PlanMilestone[]): Selection | null {
  for (const m of milestones) {
    if (m.kind === 'feed') return { kind: 'marker', id: m.id }
    if (m.kind === 'zone-start' || m.kind === 'zone-end') return { kind: 'zone', id: m.id }
  }
  return null
}
