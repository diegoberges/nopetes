import { SachetIcon, SaltIcon } from './intakeMarks'
import { useEffect, useRef, useState } from 'react'
import { usePois, type PoisStatus } from '../lib/usePois'
import { formatClock } from '../lib/plan'
import { formatClimb, formatRowKm, passageText, waterSourceParts, type PlanMilestone } from '../lib/planSheet'
import { usePlanSheet, type RowWeather } from '../lib/usePlanSheet'
import { PACE_COMPARISON_COLORS, comparePace, formatPace, formatPaceUnit } from '../lib/pace'
import { useTrackContext } from '../state/TrackContext'
import type { Selection } from '../types/track'
import { FEED_MARKER_STYLE } from './feedMarkers'
import { FeedIcon, WaterSourceIcon } from './icons'
import { WindArrow } from './WeatherBits'
import { isCalm, RELATIVE_WIND_COLOR, windHex, windWord } from './weatherLabels'
import { t } from '../i18n'

/** Earth ink for climb and slate for descent: the grade colours, dark enough for text. */
export const CLIMB_INK = '#b42318'
export const DESCENT_INK = '#2f6db3'

/** The plan as a table, in the timeline band's "Plan" tab: one row per feed, zone boundary and
 * 5 km split. Hovering a row moves the crosshair on the map; clicking a zone or feed row
 * selects it for the inspector. */
export function PlanSheetTable({ split }: Readonly<{ split: number }>) {
  const [showFountains, setShowFountains] = useStoredFlag(FOUNTAINS_KEY, false)
  const sheet = usePlanSheet(split, { withWaterSources: showFountains })
  const { state, dispatch } = useTrackContext()
  const pois = usePois()
  const scrollRef = useRef<HTMLDivElement>(null)
  const range = useRowsInView(scrollRef, sheet?.rows.length ?? 0)
  useRevealSelection(scrollRef, state.ui.selection, sheet?.rows.length ?? 0)
  if (!sheet) return null

  const { rows, raceStart, showWeather, weatherLoading, untimed } = sheet
  const hover = state.hoverDistanceMeters
  const selection = state.ui.selection
  const selectedIndex = rows.findIndex((r) => {
    const target = selectableOf(r.milestones)
    return target !== null && target.id === selection?.id
  })
  const focusIndex = Math.max(selectedIndex, 0)
  const hasPlanItems = state.zones.length > 0 || state.markers.length > 0
  const globalPace = state.settings.globalPaceSecPerKm

  // A selected zone reads as one taped block: tape above its start row, below its end row,
  // and a light tint on the rows between.
  const zoneSel = selection?.kind === 'zone' ? selection.id : null
  const zoneStart = zoneSel
    ? rows.findIndex((r) => r.milestones.some((m) => m.kind === 'zone-start' && m.id === zoneSel))
    : -1
  const zoneEnd = zoneSel
    ? rows.findIndex((r) => r.milestones.some((m) => m.kind === 'zone-end' && m.id === zoneSel))
    : -1

  // The leg the hovered point falls in (between the previous row and this one).
  const hoverIndex = hover === null ? -1 : rows.findIndex((r, i) => i > 0 && hover <= r.distance)

  const fountainCount = pois.pois.filter((p) => p.kind === 'water').length
  const first = range ? rows[range[0]] : undefined
  const last = range ? rows[range[1]] : undefined

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {/* Guide words: the stretch of course in view, like the head of a dictionary page. */}
      <div className="label-caps flex shrink-0 flex-wrap items-center gap-x-4 gap-y-1 px-4 pt-2 pb-1.5 text-[11px] text-gray-600 sm:px-5">
        <span>
          {first && last
            ? t('km {from} – {to} a la vista', {
                from: formatRowKm(first.distance),
                to: formatRowKm(last.distance),
              })
            : '\u00a0'}
        </span>
        <FountainsToggle
          on={showFountains}
          count={fountainCount}
          status={pois.status}
          onToggle={() => setShowFountains(!showFountains)}
          onRetry={pois.retry}
        />
      </div>
      <div ref={scrollRef} className="min-h-0 flex-1 overflow-auto">
        {(untimed || !hasPlanItems) && (
          <p className="px-4 pt-2 text-xs text-gray-600">
            {untimed
              ? t(
                  'Pon un ritmo objetivo o un tiempo total arriba para ver las horas de paso y poder exportar a Garmin.',
                )
              : t(
                  'Añade zonas de ritmo y avituallamientos desde la pestaña Perfil: aparecerán aquí con su hora de paso.',
                )}
          </p>
        )}
        <table className="w-full max-w-6xl border-separate border-spacing-0 text-xs">
          <caption className="sr-only">
            {t(
              'Plan de carrera por puntos. Las flechas recorren las filas; las que tienen una zona, un avituallamiento o una fuente se abren con Intro para editarlas.',
            )}
          </caption>
          <thead className="label-caps sticky top-0 z-10 bg-board text-left text-[11px] text-gray-600">
            <tr>
              <Th className="w-12 pl-4 text-right sm:w-16">km</Th>
              <Th className="w-14 text-right sm:w-20">{raceStart ? t('Hora') : t('Tiempo')}</Th>
              {/* What the row is comes right after when you get there; the figures follow. */}
              <Th className="pl-4 sm:w-72 sm:pl-6">{t('Hito')}</Th>
              {raceStart && <Th className="hidden w-20 text-right sm:table-cell">{t('Acumulado')}</Th>}
              <Th
                className="hidden w-20 text-right sm:table-cell"
                title={t('Ritmo medio entre la fila anterior del plan y esta (las fuentes no cuentan)')}
              >
                {t('Ritmo del tramo')}
              </Th>
              <Th
                className="w-24 pr-4 text-right sm:w-28"
                title={t('Desnivel positivo y negativo desde la fila anterior')}
              >
                {t('Desnivel tramo')}
              </Th>
              {showWeather && (
                <Th
                  className="hidden pr-4 pl-6 sm:table-cell"
                  title={t('Temperatura, humedad y viento previstos a tu paso')}
                >
                  {t('Meteo')}
                </Th>
              )}
            </tr>
          </thead>
          <tbody className="font-mono tabular-nums">
            {rows.map((row, i) => {
              const target = selectableOf(row.milestones)
              const selected = target !== null && target.id === selection?.id
              // A row that only marks nearby water isn't part of the plan: it reads quieter.
              const waterOnly =
                row.milestones.length > 0 && row.milestones.every((m) => m.kind === 'water-source')
              return (
                <tr
                  key={`${row.distance}-${i}`}
                  // One Tab stop for the whole sheet (the selected row, else the first); arrow
                  // keys walk every row, passage times included.
                  tabIndex={i === focusIndex ? 0 : -1}
                  aria-current={selected ? 'true' : undefined}
                  data-selected={selected || undefined}
                  onMouseEnter={() => dispatch({ type: 'SET_HOVER_DISTANCE', distanceMeters: row.distance })}
                  onMouseLeave={() => dispatch({ type: 'SET_HOVER_DISTANCE', distanceMeters: null })}
                  // A finger has no hover: touching a row reads that point (and the map follows it).
                  onPointerDown={(e) => {
                    if (e.pointerType !== 'mouse')
                      dispatch({ type: 'SET_HOVER_DISTANCE', distanceMeters: row.distance })
                  }}
                  onClick={target ? () => dispatch({ type: 'SELECT', selection: target }) : undefined}
                  onKeyDown={(e) => {
                    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
                      e.preventDefault()
                      moveRowFocus(e.currentTarget, e.key === 'ArrowDown' ? 1 : -1)
                    } else if (target && (e.key === 'Enter' || e.key === ' ')) {
                      e.preventDefault()
                      dispatch({ type: 'SELECT', selection: target })
                      focusInspector()
                    }
                  }}
                  className={`${target ? 'cursor-pointer' : ''} ${
                    waterOnly ? '[&_td]:py-1 [&_td]:!font-normal [&_td]:!text-gray-500' : ''
                  } focus-visible:bg-gray-100 ${
                    rowSelectionClass(i, selected, zoneStart, zoneEnd) ||
                    (i === hoverIndex ? 'bg-gray-100' : 'hover:bg-gray-100')
                  }`}
                >
                  <Td className="pl-4 text-right text-[13px] font-semibold text-ink">
                    {formatRowKm(row.distance)}
                  </Td>
                  <Td className="text-right text-[13px] font-semibold text-ink">
                    {passageText(row.eta, raceStart)}
                  </Td>
                  <Td wrap className="min-w-28 pl-4 font-sans sm:pl-6">
                    <Milestones milestones={row.milestones} split={row.split} globalPace={globalPace} />
                    {/* On a phone the Meteo column is gone: its line sits quietly under the hito. */}
                    {showWeather && row.weather && (
                      <p className="mt-0.5 font-mono text-[11px] text-gray-600 sm:hidden">
                        {Math.round(row.weather.temperature)}° · {Math.round(row.weather.windSpeed)} km/h
                        {windWord(row.weather.relative, row.weather.windSpeed) &&
                          ` ${windWord(row.weather.relative, row.weather.windSpeed)}`}
                      </p>
                    )}
                  </Td>
                  {raceStart && (
                    <Td className="hidden text-right text-gray-600 sm:table-cell">
                      {row.eta === null ? '—' : formatClock(row.eta)}
                    </Td>
                  )}
                  {/* Like a splits table: each row shows the leg that ends at it, the stretch
                      run to get here. Fountain rows have no leg of their own. */}
                  <Td className="hidden text-right text-gray-700 sm:table-cell">
                    {row.legPace !== null && formatPace(row.legPace)}
                  </Td>
                  <Td className="pr-4 text-right">
                    {(Math.round(row.gain) !== 0 || Math.round(row.loss) !== 0) && (
                      <Climb gain={row.gain} loss={row.loss} />
                    )}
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
    </div>
  )
}

/** Selection marks for a row: a selected feed is taped top and bottom; a selected zone is
 * one block from its start row to its end row. */
function rowSelectionClass(i: number, selected: boolean, zoneStart: number, zoneEnd: number): string {
  if (zoneStart >= 0 && zoneEnd >= 0 && i >= zoneStart && i <= zoneEnd) {
    if (i === zoneStart && i === zoneEnd) return 'row-taped'
    if (i === zoneStart) return 'row-tape-top'
    if (i === zoneEnd) return 'row-tape-bottom'
    return 'row-tinted'
  }
  return selected ? 'row-taped' : ''
}

const FOUNTAINS_KEY = 'nopetes:sheet-fountains'

/** A boolean remembered in this browser (blocked storage just forgets it). */
function useStoredFlag(key: string, initial: boolean): [boolean, (v: boolean) => void] {
  const [value, setValue] = useState(() => {
    try {
      const saved = localStorage.getItem(key)
      return saved === null ? initial : saved === '1'
    } catch {
      return initial
    }
  })
  function set(v: boolean) {
    setValue(v)
    try {
      localStorage.setItem(key, v ? '1' : '0')
    } catch {
      // Private mode or blocked storage: it just won't be remembered.
    }
  }
  return [value, set]
}

/** First and last table row visible in the scroll box, for the guide words. */
/** When something is selected (on the map, the profile, or just added), its row scrolls into
 * view and flashes once, so the result of the click is always on screen. */
function useRevealSelection(
  box: React.RefObject<HTMLDivElement | null>,
  selection: Selection | null,
  rowCount: number,
) {
  const id = selection?.id ?? null
  useEffect(() => {
    if (!id) return
    const frame = requestAnimationFrame(() => {
      const row = box.current?.querySelector<HTMLTableRowElement>('tr[data-selected]')
      if (!row) return
      row.scrollIntoView({ block: 'center', behavior: 'smooth' })
      row.classList.remove('row-flash')
      row.getBoundingClientRect() // force a reflow so the animation restarts
      row.classList.add('row-flash')
    })
    return () => cancelAnimationFrame(frame)
  }, [box, id, rowCount])
}

function useRowsInView(
  box: React.RefObject<HTMLDivElement | null>,
  rowCount: number,
): [number, number] | null {
  const [range, setRange] = useState<[number, number] | null>(null)
  useEffect(() => {
    const el = box.current
    if (!el) return
    let frame = 0
    function measure() {
      if (!el) return
      const rows = el.querySelectorAll<HTMLTableRowElement>('tbody tr')
      const head = el.querySelector('thead')?.getBoundingClientRect().bottom ?? el.getBoundingClientRect().top
      const bottom = el.getBoundingClientRect().bottom
      let a = -1
      let b = -1
      rows.forEach((r, i) => {
        const box = r.getBoundingClientRect()
        if (box.bottom > head + 4 && box.top < bottom - 4) {
          if (a < 0) a = i
          b = i
        }
      })
      setRange(a < 0 ? null : [a, b])
    }
    const schedule = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(measure)
    }
    schedule()
    el.addEventListener('scroll', schedule, { passive: true })
    const observer = new ResizeObserver(schedule)
    observer.observe(el)
    // Rows change height when weather lines or fountains come in: measure again then too.
    const body = el.querySelector('tbody')
    if (body) observer.observe(body)
    return () => {
      cancelAnimationFrame(frame)
      el.removeEventListener('scroll', schedule)
      observer.disconnect()
    }
  }, [box, rowCount])
  return range
}

/** "Fuentes cercanas (8)": OpenStreetMap water near the route, folded out of the sheet by
 * default (they aren't part of the plan). Says when they are still loading or failed. */
function FountainsToggle({
  on,
  count,
  status,
  onToggle,
  onRetry,
}: Readonly<{
  on: boolean
  count: number
  status: PoisStatus
  onToggle: () => void
  onRetry: () => void
}>) {
  if (status === 'loading')
    return <span className="ml-auto normal-case">{t('Buscando fuentes en OpenStreetMap…')}</span>
  if (status === 'error') {
    return (
      <span className="ml-auto flex items-center gap-2 normal-case">
        {t('No se pudieron cargar las fuentes')}
        <button type="button" onClick={onRetry} className="label-caps text-ink underline underline-offset-2">
          {t('Reintentar')}
        </button>
      </span>
    )
  }
  if (status !== 'ready' || count === 0) return null
  return (
    <label className="ml-auto flex cursor-pointer items-center gap-1.5 text-ink">
      <input
        type="checkbox"
        checked={on}
        onChange={onToggle}
        className="h-3.5 w-3.5 rounded-none border-ink accent-ink"
      />
      {t('Fuentes cercanas ({n})', { n: count })}
    </label>
  )
}

function Th({
  className = '',
  children,
  title,
}: Readonly<{
  className?: string
  children: React.ReactNode
  title?: string
}>) {
  return (
    <th
      scope="col"
      title={title}
      className={`border-b border-ink px-2 py-1.5 font-semibold whitespace-nowrap ${className}`}
    >
      {children}
    </th>
  )
}

function Td({
  className = '',
  wrap = false,
  children,
}: Readonly<{
  className?: string
  wrap?: boolean
  children: React.ReactNode
}>) {
  return (
    <td className={`border-b border-gray-200 px-2 py-2 ${wrap ? '' : 'whitespace-nowrap'} ${className}`}>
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
      <span title={t('Humedad relativa')}>{Math.round(weather.humidity)} %</span>
      <span className="inline-flex items-center gap-1">
        {/* The wind's colour rides on its arrow, as on the map; the words stay in ink. */}
        <span style={{ color: windHex(weather.relative, weather.windSpeed) }}>
          <WindArrow from={weather.windFrom} className="h-3 w-3" />
        </span>
        {Math.round(weather.windSpeed)} km/h
      </span>
      {windWord(weather.relative, weather.windSpeed) && (
        <span
          className={`font-sans ${weather.relative && !isCalm(weather.windSpeed) ? RELATIVE_WIND_COLOR[weather.relative] : 'text-gray-600'}`}
        >
          {windWord(weather.relative, weather.windSpeed)}
        </span>
      )}
    </span>
  )
}

function Milestones({
  milestones,
  split,
  globalPace,
}: Readonly<{ milestones: PlanMilestone[]; split: boolean; globalPace: number | null }>) {
  if (milestones.length === 0 && !split) return null
  return (
    <ul className="flex flex-wrap items-center gap-x-4 gap-y-0.5">
      {/* Every split says so (a printed sheet must tell rows apart), and keeps saying so when a
          take is written on it. */}
      {split && <li className="label-caps text-[12px] text-gray-600">{t('Parcial')}</li>}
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
  if (m.kind === 'intake') {
    // A gel sachet (crimped top, never a zone's square) and/or a salt pill.
    return (
      <span className="flex shrink-0 items-center gap-0.5">
        {m.grams > 0 && <SachetIcon className="h-4 w-3" />}
        {m.salt && <SaltIcon className="h-2 w-3.5" />}
      </span>
    )
  }
  return <span className="h-2 w-2 rounded-full bg-gray-900" />
}

function MilestoneLabel({ milestone: m }: Readonly<{ milestone: PlanMilestone }>) {
  switch (m.kind) {
    case 'start':
      return <span className="label-caps text-[12px] text-ink">{t('Salida')}</span>
    case 'finish':
      return <span className="label-caps text-[12px] text-ink">{t('Meta')}</span>
    case 'zone-end':
      return <span className="label-caps text-[12px] text-gray-600">{t('Fin de zona')}</span>
    case 'feed':
      return (
        <span className="text-ink">
          <span className="label-caps text-[12px]">{FEED_MARKER_STYLE[m.feedType].label}</span>
          {m.note && <span className="font-sans text-xs text-gray-600"> · {m.note}</span>}
        </span>
      )
    case 'zone-start':
      return (
        <span className="text-ink">
          <span className="label-caps text-[12px]">{t('Zona {pace}', { pace: formatPaceUnit(m.pace) })}</span>
          {m.note && <span className="font-sans text-xs text-gray-600"> · {m.note}</span>}
        </span>
      )
    case 'intake':
      if (m.grams <= 0) return <span className="label-caps text-[12px] text-ink">{t('Pastilla de sal')}</span>
      return (
        <span className="text-ink">
          <span className="label-caps text-[12px]">{t('Toma {n}', { n: m.index })}</span>
          <span className="font-sans text-xs text-gray-600">
            {' '}
            · {m.grams} g<span className="max-sm:hidden"> {t('de hidratos')}</span>
            {m.salt && <span className="text-ink"> + {t('sal')}</span>}
          </span>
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

/** Arrow keys walk the openable rows of the sheet, like a list. */
function moveRowFocus(row: HTMLTableRowElement, step: 1 | -1) {
  const rows = [...(row.closest('tbody')?.querySelectorAll<HTMLTableRowElement>('tr') ?? [])]
  rows[rows.indexOf(row) + step]?.focus()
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
    if (m.kind === 'water-source') return { kind: 'poi', id: m.id }
  }
  return null
}
