import { CloseButton } from './icons'
import { createPortal } from 'react-dom'
import { IntakeMarks } from './elevation/IntakeMarks'
import { CommitInput } from './CommitInput'
import { useIntakes } from '../lib/useIntakes'
import { INTAKE_EVERY_OPTIONS, parseCarbsPerHour, type Intake } from '../lib/nutrition'
import { useEffect, useMemo, useRef, useState } from 'react'
import { formatElevation, formatPace } from '../lib/pace'
import { formatClock } from '../lib/plan'
import { usePlan } from '../lib/usePlan'
import { findNearestIndexByDistance } from '../lib/geo'
import { segmentGrades } from '../lib/terrain'
import { usePointInfo, type PointInfo } from '../lib/usePointInfo'
import { useWindAlongRoute } from '../lib/useWindAlongRoute'
import { useElementSize } from '../lib/useElementSize'
import { useMediaQuery } from '../lib/useMediaQuery'
import { zoneRangeFromDrag } from '../lib/zones'
import { usePlans } from '../state/PlansContext'
import { useStrava } from '../state/StravaContext'
import { useTrackContext } from '../state/TrackContext'
import { raceStartOf } from '../state/trackReducer'
import type { AppState, Selection, TimelineTool } from '../types/track'
import { AxesGrid } from './elevation/AxesGrid'
import { ElevationPath } from './elevation/ElevationPath'
import { HoverCrosshair } from './elevation/HoverCrosshair'
import { MarkerPins } from './elevation/MarkerPins'
import { PoiMarks } from './elevation/PoiMarks'
import { buildProfileScales, distanceAtClientX } from './elevation/scales'
import { WIND_LANE_HEIGHT, WindLane } from './elevation/WindLane'
import { TimeTicks } from './elevation/TimeTicks'
import { ZoneBands } from './elevation/ZoneBands'
import { FEED_MARKER_STYLE } from './feedMarkers'
import { SPLIT_OPTIONS, type SplitMeters } from '../lib/planSheet'
import { useSplitInterval } from '../lib/useSplitInterval'
import { PlanActions } from './PlanPrint'
import { PlanSheetTable } from './PlanSheet'
import { GRADE_BANDS, GRADE_COLOR_WINDOW_METERS } from './gradeColors'
import { FeedIcon } from './icons'
import { ShortcutsHelp } from './ShortcutsHelp'
import { segmentClass } from './fieldStyles'
import { ToolButton } from './ui'
import { WindArrow } from './WeatherBits'
import { RELATIVE_WIND_COLOR, isCalm, windWord } from './weatherLabels'
import { rich, t } from '../i18n'

/** 6:00/km, used for new zones until the user sets a target pace. */
const FALLBACK_ZONE_PACE_SEC_PER_KM = 360

const SECTION_CLASS = 'flex shrink-0 flex-col border-t border-ink bg-board'
/** Band height. The profile shares the screen with the map; the plan is the product, so its
 * tab takes more of it (the map shrinks). On a phone, where the plan is read rather than
 * built, the Plan tab leaves the map a strip that follows the row you touch. */
const BAND_HEIGHT = {
  profile: 'h-[clamp(260px,46dvh,420px)] sm:h-[clamp(220px,34vh,340px)]',
  plan: 'h-[clamp(300px,calc(100dvh-330px),760px)] sm:h-[clamp(260px,40vh,440px)]',
}

/** Grade colours at rest on the profile: soft enough that the pace zones lead. */
const GRADE_REST_OPACITY = 0.4

/** Keyboard cursor step along the profile, and how close a feed must be to open it. */
const KEYBOARD_STEP_METERS = 100
const KEYBOARD_PICK_METERS = 250

const TOUCH_TOOL_HINTS: Record<TimelineTool, string> = {
  zone: t('Arrastra el dedo sobre el perfil para marcar la zona (o toca para 1 km)'),
  food: t('Toca el perfil donde quieras la comida'),
  drink: t('Toca el perfil donde quieras el agua'),
}

const TOOL_HINTS: Record<TimelineTool, string> = {
  zone: t('Arrastra sobre el perfil para marcar la zona (clic: 1 km; teclado: flechas e Intro)'),
  food: t('Haz clic en el perfil para colocar la comida (o flechas e Intro)'),
  drink: t('Haz clic en el perfil para colocar el agua (o flechas e Intro)'),
}

/** The race timeline: elevation profile with pace zones and feed markers on top. Everything
 * in the plan is created and edited directly here (and inspected in the floating panel). */
export function Timeline() {
  const { state, dispatch } = useTrackContext()
  const track = state.track
  const tool = state.ui.tool

  const [containerRef, { width, height }] = useElementSize<HTMLDivElement>()
  const svgRef = useRef<SVGSVGElement>(null)
  const [draft, setDraft] = useState<{ anchor: number; current: number } | null>(null)
  const [view, setView] = useState<BandView>(readBandView)
  const [split, setSplit] = useSplitInterval(track)
  const wide = useMediaQuery('(min-width: 1024px)')
  const phone = useMediaQuery('(max-width: 639px)')

  const wind = useWindAlongRoute()
  const plan = usePlan()
  const raceStart = raceStartOf(state.settings)
  const laneHeight = wind.length > 0 ? WIND_LANE_HEIGHT : 0
  const scales = useMemo(() => {
    if (!track || width <= 0 || height <= 0) return null
    return buildProfileScales(track.points, track.totalDistanceMeters, width, height, laneHeight)
  }, [track, width, height, laneHeight])
  const grades = useMemo(() => (track ? segmentGrades(track.points, GRADE_COLOR_WINDOW_METERS) : []), [track])

  if (!track) return <FirstSteps />
  const total = track.totalDistanceMeters
  const totalSeconds = plan.etaAt(total)

  function distanceAt(clientX: number): number {
    return scales && svgRef.current ? distanceAtClientX(svgRef.current, clientX, scales, total) : 0
  }

  function handlePointerDown(e: React.PointerEvent<SVGSVGElement>) {
    const distance = distanceAt(e.clientX)
    if (tool === 'zone') {
      e.currentTarget.setPointerCapture(e.pointerId)
      setDraft({ anchor: distance, current: distance })
    } else if (tool === 'food' || tool === 'drink') {
      dispatch({
        type: 'ADD_MARKER',
        marker: { id: crypto.randomUUID(), type: tool, distanceMeters: distance },
      })
    } else {
      dispatch({ type: 'SELECT', selection: null })
      // A finger has no hover: a tap (or drag) is how you read a point.
      if (e.pointerType !== 'mouse') dispatch({ type: 'SET_HOVER_DISTANCE', distanceMeters: distance })
    }
  }

  function handlePointerMove(e: React.PointerEvent<SVGSVGElement>) {
    const distance = distanceAt(e.clientX)
    dispatch({ type: 'SET_HOVER_DISTANCE', distanceMeters: distance })
    if (draft) setDraft({ ...draft, current: distance })
  }

  function handlePointerUp() {
    if (draft) finishZone(draft)
  }

  function finishZone(d: { anchor: number; current: number }) {
    const range = zoneRangeFromDrag(state.zones, d.anchor, d.current, total)
    setDraft(null)
    if (!range) return
    dispatch({
      type: 'ADD_ZONE',
      zone: {
        id: crypto.randomUUID(),
        startDistanceMeters: range.start,
        endDistanceMeters: range.end,
        paceSecPerKm: state.settings.globalPaceSecPerKm ?? FALLBACK_ZONE_PACE_SEC_PER_KM,
      },
    })
  }

  /** The profile works from the keyboard too: arrows move a cursor along the route (Shift for
   * 1 km steps) and Enter places the armed tool there (twice for a zone: start, then end), or
   * opens the zone or feed under the cursor. */
  function handleKeyDown(e: React.KeyboardEvent<SVGSVGElement>) {
    const cursor = state.hoverDistanceMeters ?? draft?.current ?? 0
    const step = e.shiftKey ? 1000 : KEYBOARD_STEP_METERS
    const moves: Record<string, number> = {
      ArrowRight: cursor + step,
      ArrowUp: cursor + step,
      ArrowLeft: cursor - step,
      ArrowDown: cursor - step,
      PageUp: cursor + 5000,
      PageDown: cursor - 5000,
      Home: 0,
      End: total,
    }
    if (e.key in moves) {
      e.preventDefault()
      const next = Math.min(Math.max(moves[e.key], 0), total)
      dispatch({ type: 'SET_HOVER_DISTANCE', distanceMeters: next })
      if (draft) setDraft({ ...draft, current: next })
      return
    }
    if (e.key === 'Escape' && draft) {
      setDraft(null)
      return
    }
    if (e.key !== 'Enter' && e.key !== ' ') return
    e.preventDefault()
    if (tool === 'zone') {
      if (draft) finishZone({ ...draft, current: cursor })
      else setDraft({ anchor: cursor, current: cursor })
    } else if (tool === 'food' || tool === 'drink') {
      dispatch({
        type: 'ADD_MARKER',
        marker: { id: crypto.randomUUID(), type: tool, distanceMeters: cursor },
      })
    } else {
      const selection = selectionAt(cursor)
      if (selection) dispatch({ type: 'SELECT', selection })
    }
  }

  function selectionAt(d: number): Selection | null {
    const near = state.markers
      .map((m) => ({ m, gap: Math.abs(m.distanceMeters - d) }))
      .filter(({ gap }) => gap <= KEYBOARD_PICK_METERS)
      .sort((a, b) => a.gap - b.gap)[0]
    if (near) return { kind: 'marker', id: near.m.id }
    const zone = state.zones.find((z) => d >= z.startDistanceMeters && d <= z.endDistanceMeters)
    return zone ? { kind: 'zone', id: zone.id } : null
  }

  const draftRange = draft
    ? (zoneRangeFromDrag(state.zones, draft.anchor, draft.current, total) ?? {
        start: draft.anchor,
        end: draft.anchor,
      })
    : null

  function toggleTool(next: TimelineTool) {
    dispatch({ type: 'SET_TOOL', tool: tool === next ? null : next })
  }

  function showView(next: BandView) {
    if (next === 'plan' && tool) dispatch({ type: 'SET_TOOL', tool: null })
    setView(next)
    try {
      localStorage.setItem(BAND_VIEW_KEY, next)
    } catch {
      // Private mode or blocked storage: the tab just won't be remembered.
    }
  }

  return (
    <section className={`${SECTION_CLASS} ${BAND_HEIGHT[view]}`}>
      {/* On a phone the Perfil toolbar is one row that scrolls sideways, so the profile keeps its
          height; the Plan toolbar wraps, so "Exportar a Garmin" is always in view. */}
      <div
        className={`flex min-h-12 items-center gap-2 border-b border-gray-200 px-3 py-1.5 sm:flex-wrap sm:px-5 ${
          view === 'plan'
            ? 'flex-wrap'
            : // The fade at the right edge says the row scrolls on.
              'max-sm:overflow-x-auto max-sm:whitespace-nowrap max-sm:[mask-image:linear-gradient(to_right,#000_calc(100%-2.5rem),transparent)] max-sm:pr-8'
        }`}
      >
        <BandTabs view={view} onChange={showView} />
        {view === 'plan' ? (
          <>
            {phone ? (
              <StrategySheet split={split} onSplit={setSplit} />
            ) : (
              <>
                <SplitSelector value={split} onChange={setSplit} />
                <NutritionControl />
              </>
            )}
            {!wide && <PlanActions split={split} />}
            <div className={wide ? 'ml-auto' : ''}>
              <ShortcutsHelp />
            </div>
          </>
        ) : (
          <>
            <ToolButton toggle active={tool === 'zone'} onClick={() => toggleTool('zone')}>
              <span className="inline-block h-2.5 w-2.5 border-[1.5px] border-current" /> {t('Zona de ritmo')}
            </ToolButton>
            {(['food', 'drink'] as const).map((type) => (
              <ToolButton key={type} toggle active={tool === type} onClick={() => toggleTool(type)}>
                <span style={{ color: tool === type ? undefined : FEED_MARKER_STYLE[type].ink }}>
                  <FeedIcon type={type} />
                </span>
                {FEED_MARKER_STYLE[type].label}
              </ToolButton>
            ))}
            <label
              className="label-caps ml-1 flex cursor-pointer items-center gap-1.5 text-[11px] text-ink pointer-coarse:min-h-9"
              title={t(
                'Reparte el tiempo de cada tramo según la pendiente: más lento subiendo, más rápido bajando. El tiempo total no cambia.',
              )}
            >
              <input
                type="checkbox"
                className="h-3.5 w-3.5 rounded-none border-ink accent-ink focus:ring-ink"
                checked={state.settings.terrainAdjust}
                onChange={(e) => dispatch({ type: 'SET_TERRAIN_ADJUST', enabled: e.target.checked })}
              />
              {t('Ajustar ritmo al desnivel')}
            </label>
            <GradeLegend />
            {/* Help: how the plan is computed, plus the keyboard shortcuts (hidden on touch). */}
            <div className="ml-auto">
              <ShortcutsHelp />
            </div>
          </>
        )}
      </div>

      {view === 'plan' && (
        <div
          id="band-panel-plan"
          role="tabpanel"
          aria-labelledby="band-tab-plan"
          className="flex min-h-0 flex-1"
        >
          <div className="flex min-h-0 min-w-0 flex-1 flex-col">
            <PlanSheetTable split={split} />
          </div>
          {wide && <PlanActions split={split} column />}
        </div>
      )}
      {/* The profile stays mounted (hidden) on the Plan tab so its size observer keeps working.
          The status line has a fixed height, so hovering never resizes the profile. */}
      <div
        id="band-panel-profile"
        role="tabpanel"
        aria-labelledby="band-tab-profile"
        hidden={view !== 'profile'}
        className="flex min-h-0 flex-1 flex-col"
      >
        <ProfileStatus grades={grades} zoneStarted={draft !== null} />
        <div ref={containerRef} className="relative min-h-0 flex-1">
          {scales && (
            <svg
              ref={svgRef}
              width={width}
              height={height}
              role="slider"
              tabIndex={0}
              aria-label={t('Perfil de la ruta')}
              aria-roledescription={t('perfil')}
              aria-valuemin={0}
              aria-valuemax={Math.round(total)}
              aria-valuenow={Math.round(state.hoverDistanceMeters ?? 0)}
              aria-valuetext={`km ${((state.hoverDistanceMeters ?? 0) / 1000).toFixed(1)}`}
              aria-keyshortcuts="ArrowLeft ArrowRight Enter"
              className={`absolute inset-0 touch-none select-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ink ${tool ? 'cursor-crosshair' : ''}`}
              onKeyDown={handleKeyDown}
              onBlur={() => {
                setDraft(null)
                dispatch({ type: 'SET_HOVER_DISTANCE', distanceMeters: null })
              }}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerLeave={(e) => {
                // Lifting a finger also "leaves"; keep the tapped point's readout until the next tap.
                if (e.pointerType === 'mouse') dispatch({ type: 'SET_HOVER_DISTANCE', distanceMeters: null })
              }}
            >
              <AxesGrid scales={scales} />
              {/* Terrain first, softened; the plan's zones sit on top of it. */}
              <ElevationPath
                points={track.points}
                grades={grades}
                scales={scales}
                restOpacity={GRADE_REST_OPACITY}
                hoverDistance={state.hoverDistanceMeters}
              />
              <ZoneBands scales={scales} />
              {totalSeconds !== null && totalSeconds > 0 && (
                <TimeTicks
                  scales={scales}
                  totalSeconds={totalSeconds}
                  distanceAt={plan.distanceAt}
                  raceStart={raceStart}
                />
              )}
              {draftRange && (
                <rect
                  x={scales.x(draftRange.start)}
                  y={scales.top}
                  width={Math.max(scales.x(draftRange.end) - scales.x(draftRange.start), 1)}
                  height={scales.bottom - scales.top}
                  className="pointer-events-none fill-ink/10 stroke-ink"
                  strokeDasharray="4 3"
                />
              )}
              <WindLane points={wind} scales={scales} total={total} />
              <PoiMarks
                scales={scales}
                eleAt={(d) => track.points[findNearestIndexByDistance(track.points, d)].ele}
              />
              <IntakeMarks scales={scales} />
              <MarkerPins scales={scales} />
              <HoverCrosshair
                points={track.points}
                hoverDistanceMeters={state.hoverDistanceMeters}
                scales={scales}
              />
            </svg>
          )}
        </div>
      </div>
    </section>
  )
}

/** One fixed line above the profile. While you move over the route it reads out the point
 * (km, altitude, grade, passage time, pace and weather); otherwise it says what to do next:
 * set a pace, mark the first zone or feed, or how to use the armed tool. */
function ProfileStatus({ grades, zoneStarted }: Readonly<{ grades: number[]; zoneStarted: boolean }>) {
  const { state } = useTrackContext()
  const info = usePointInfo(state.hoverDistanceMeters)
  const tool = state.ui.tool
  const touch = useMediaQuery('(pointer: coarse)')
  const message = statusMessage(state, zoneStarted, touch)

  return (
    <div className="flex h-6 shrink-0 items-center gap-4 overflow-hidden px-3 text-xs whitespace-nowrap">
      {(tool || !info) && (
        <p className={`min-w-0 truncate ${tool ? 'font-semibold text-ink' : 'text-gray-600'}`}>{message}</p>
      )}
      {info && <PointReadout info={info} grades={grades} />}
    </div>
  )
}

/** What to do next, worded for the hand in use: a finger taps and drags, a mouse hovers and
 * has a keyboard with shortcuts. */
function statusMessage(state: AppState, zoneStarted: boolean, touch: boolean): React.ReactNode {
  const tool = state.ui.tool
  if (tool === 'zone' && zoneStarted)
    return t('Mueve con las flechas y pulsa Intro para cerrar la zona · Esc para cancelar')
  if (tool) return touch ? TOUCH_TOOL_HINTS[tool] : `${TOOL_HINTS[tool]} · ${t('Esc para cancelar')}`
  if (state.settings.globalPaceSecPerKm === null && state.zones.length === 0) {
    return rich(
      'Empieza por el <b>ritmo objetivo</b> o el <b>tiempo total</b>, arriba: así sabrás a qué hora pasas por cada punto',
      { b: strong },
    )
  }
  if (state.zones.length === 0 && state.markers.length === 0) {
    return rich(
      'Con <b>Zona de ritmo</b> arrastra sobre el perfil para correr un tramo a otro ritmo, y coloca la <b>comida</b> y el <b>agua</b>. Todo aparece luego en la pestaña Plan',
      { b: strong },
    )
  }
  return touch
    ? t('Toca el perfil para leer cada punto · una zona: toca su tira')
    : t('Pasa el ratón por el perfil o el mapa para ver cada punto · ? muestra los atajos de teclado')
}

function strong(chunk: string) {
  return <span className="font-medium text-gray-800">{chunk}</span>
}

function PointReadout({ info, grades }: Readonly<{ info: PointInfo; grades: number[] }>) {
  const { state } = useTrackContext()
  const points = state.track?.points
  const w = info.weather
  return (
    <dl className="ml-auto flex shrink-0 items-center gap-x-4 font-mono tabular-nums text-gray-600">
      <Readout label="km" value={(info.distance / 1000).toFixed(2)} />
      <Readout label={t('alt')} value={formatElevation(info.elevation)} className="max-sm:hidden" />
      {points && grades.length > 0 && (
        <Readout
          label={t('pend')}
          title={t('pendiente')}
          value={formatGrade(grades[findNearestIndexByDistance(points, info.distance)])}
        />
      )}
      <Readout label={t('tiempo')} value={info.eta !== null ? formatClock(info.eta) : '—'} />
      {info.clock && <Readout label={t('hora')} value={info.clock} className="max-sm:hidden" />}
      <Readout label={t('ritmo aquí')} value={info.pace !== null ? `${formatPace(info.pace)}/km` : '—'} />
      {/* On a phone the line keeps km, grade, passage and pace; the map card has the rest. */}
      {w && (
        <div className="contents max-sm:hidden">
          <Readout label={t('temp')} value={`${Math.round(w.temperature)}°C`} />
          <Readout label={t('hum')} title={t('humedad')} value={`${Math.round(w.humidity)}%`} />
          <div className="flex items-center gap-1">
            <dt className="sr-only">{t('viento')}</dt>
            <WindArrow from={w.windFrom} className="h-3 w-3" />
            <dd>
              {Math.round(w.windSpeed)} km/h
              {windWord(w.relative, w.windSpeed) && (
                <span
                  className={`ml-1 font-sans ${w.relative && !isCalm(w.windSpeed) ? RELATIVE_WIND_COLOR[w.relative] : 'text-gray-600'}`}
                >
                  {windWord(w.relative, w.windSpeed)}
                </span>
              )}
            </dd>
          </div>
        </div>
      )}
    </dl>
  )
}

const FIRST_STEPS: { title: string; text: string; pointerText?: string }[] = [
  {
    title: t('Carga la ruta'),
    text: t('Una ruta de Strava o un archivo .gpx.'),
    // Dropping a file only makes sense with a mouse.
    pointerText: ` ${t('Puedes soltarlo en cualquier parte de la página.')}`,
  },
  {
    title: t('Pon tu ritmo o tu tiempo'),
    text: t('Verás a qué hora pasas por cada punto y el tiempo que se espera allí.'),
  },
  {
    title: t('Marca zonas y avituallamientos'),
    text: t('Sobre el perfil. Luego imprime la hoja, cópiala o pásala a tu Garmin.'),
  },
]

/** The band before any route is loaded: the three steps from nothing to a plan you can take
 * to the race, and the button for the first one. */
function FirstSteps() {
  const { state, dispatch } = useTrackContext()
  const { status: stravaStatus } = useStrava()
  const { plans, setDrawerOpen } = usePlans()
  const activeCount = plans.filter((p) => !p.archivedAt).length
  return (
    <section
      className={`${SECTION_CLASS} ${BAND_HEIGHT.profile} items-center overflow-y-auto px-4 pt-6 pb-4 sm:pt-8`}
    >
      <div className="w-full max-w-3xl">
        <ol className="grid gap-x-8 gap-y-3 sm:grid-cols-3">
          {FIRST_STEPS.map((step, i) => (
            <li key={step.title} className="flex gap-3">
              <span className="font-mono text-2xl leading-none font-bold text-ink">{i + 1}</span>
              <div>
                <h2 className="label-caps text-sm text-ink">{step.title}</h2>
                <p className="mt-0.5 text-xs leading-relaxed text-pretty text-gray-600">
                  {step.text}
                  {step.pointerText && <span className="pointer-coarse:hidden">{step.pointerText}</span>}
                </p>
              </div>
            </li>
          ))}
        </ol>
        {!state.ui.importPanelOpen && (
          <div className="mt-4 flex flex-wrap items-center gap-2.5 pl-6">
            <ToolButton
              primary
              data-import-opener
              onClick={() => dispatch({ type: 'SET_IMPORT_PANEL_OPEN', open: true })}
            >
              {t('Importar ruta')}
            </ToolButton>
            {stravaStatus === 'connected' && activeCount > 0 && (
              <ToolButton onClick={() => setDrawerOpen(true)}>
                {t('Abrir uno de mis planes ({n})', { n: activeCount })}
              </ToolButton>
            )}
          </div>
        )}
      </div>
    </section>
  )
}

type BandView = 'profile' | 'plan'

/** Last band tab the user opened, remembered per browser. */
const BAND_VIEW_KEY = 'run-planification:band-view'

function readBandView(): BandView {
  try {
    return localStorage.getItem(BAND_VIEW_KEY) === 'plan' ? 'plan' : 'profile'
  } catch {
    return 'profile'
  }
}

const BAND_VIEWS: { id: BandView; label: string }[] = [
  { id: 'profile', label: t('Perfil') },
  { id: 'plan', label: t('Plan') },
]

/** Perfil | Plan: the same band shows the editable profile or the plan as a table. A view
 * switch, so it uses the neutral segmented style (like Asfalto/Trail), not the action blue. */
function BandTabs({ view, onChange }: Readonly<{ view: BandView; onChange: (v: BandView) => void }>) {
  function onKeyDown(e: React.KeyboardEvent<HTMLDivElement>) {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
    e.preventDefault()
    const next = view === 'profile' ? 'plan' : 'profile'
    onChange(next)
    document.getElementById(`band-tab-${next}`)?.focus()
  }
  return (
    <div
      role="tablist"
      aria-label={t('Vista de la banda inferior')}
      onKeyDown={onKeyDown}
      className="mr-3 flex"
    >
      {BAND_VIEWS.map((v) => {
        const active = v.id === view
        return (
          <button
            key={v.id}
            id={`band-tab-${v.id}`}
            type="button"
            role="tab"
            aria-selected={active}
            aria-controls={`band-panel-${v.id}`}
            tabIndex={active ? 0 : -1}
            onClick={() => onChange(v.id)}
            className={`${segmentClass(active, { tape: true })} text-sm`}
          >
            {v.label}
          </button>
        )
      })}
    </div>
  )
}

/** Split interval for the plan sheet: 1, 2 or 5 km (defaults by race distance). */
function SplitSelector({
  value,
  onChange,
}: Readonly<{ value: SplitMeters; onChange: (v: SplitMeters) => void }>) {
  return (
    <fieldset className="label-caps flex items-center gap-1 text-[11px] text-gray-600">
      <legend className="sr-only">{t('Intervalo de parciales')}</legend>
      <span aria-hidden="true">{t('Parciales cada')}</span>
      <div className="flex">
        {SPLIT_OPTIONS.map((m) => {
          const active = m === value
          return (
            <button
              key={m}
              type="button"
              aria-pressed={active}
              aria-label={t('Parciales cada {n} km', { n: m / 1000 })}
              onClick={() => onChange(m)}
              className={`${segmentClass(active)} px-2 text-xs`}
            >
              {m / 1000}
            </button>
          )
        })}
      </div>
      <span aria-hidden="true">km</span>
    </fieldset>
  )
}

/** Phone only: splits and the nutrition strategy fold into one summary chip ("5 km · 60 g/h ·
 * sal") that opens a bottom sheet; on a phone the plan is read, and the strategy is set once. */
function StrategySheet({
  split,
  onSplit,
}: Readonly<{ split: SplitMeters; onSplit: (v: SplitMeters) => void }>) {
  const { state } = useTrackContext()
  const { carbsPerHour, saltEveryHour } = state.settings.nutrition
  const [open, setOpen] = useState(false)
  const chipRef = useRef<HTMLButtonElement>(null)
  const sheetRef = useRef<HTMLDivElement>(null)
  // A real modal: focus moves into the sheet, Tab stays inside it, Escape closes it, and focus
  // returns to the chip.
  useEffect(() => {
    if (!open) return
    const chip = chipRef.current
    const focusables = () =>
      [...(sheetRef.current?.querySelectorAll<HTMLElement>('button, input, [tabindex="0"]') ?? [])].filter(
        (el) => !el.hasAttribute('disabled'),
      )
    focusables()[1]?.focus() // the first control after the close button
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
      if (e.key !== 'Tab') return
      const list = focusables()
      if (list.length === 0) return
      const first = list[0]
      const last = list[list.length - 1]
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault()
        first.focus()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      chip?.focus()
    }
  }, [open])
  const summary = [
    `${split / 1000} km`,
    carbsPerHour !== null && `${carbsPerHour} g/h`,
    saltEveryHour && t('sal'),
  ]
    .filter(Boolean)
    .join(' · ')
  return (
    <>
      <button
        ref={chipRef}
        type="button"
        aria-expanded={open}
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
        className="label-caps flex min-h-11 items-center gap-2 border border-gray-300 px-3 text-[11px] text-ink"
      >
        {t('Estrategia')}
        <span className="font-mono text-xs font-semibold tracking-normal normal-case text-gray-700">
          {summary}
        </span>
      </button>
      {open &&
        createPortal(
          <>
            <button
              type="button"
              aria-label={t('Cerrar estrategia')}
              tabIndex={-1}
              onClick={() => setOpen(false)}
              className="fixed inset-0 z-[1190] bg-ink/10"
            />
            <div
              ref={sheetRef}
              role="dialog"
              aria-modal="true"
              aria-label={t('Estrategia')}
              className="fixed inset-x-0 bottom-0 z-[1200] flex max-h-[70dvh] flex-col border-t border-ink bg-white pb-[env(safe-area-inset-bottom)]"
            >
              <div className="flex shrink-0 items-center justify-between border-b border-ink px-4 py-2">
                <h2 className="label-caps text-sm text-ink">{t('Estrategia')}</h2>
                <CloseButton label={t('Cerrar estrategia')} onClick={() => setOpen(false)} />
              </div>
              <div className="flex flex-col items-start gap-4 overflow-y-auto px-4 py-4">
                <SplitSelector value={split} onChange={onSplit} />
                <NutritionControl />
              </div>
            </div>
          </>,
          document.body,
        )}
    </>
  )
}

/** The carbohydrate strategy: grams per hour and how often to take them. The takes then
 * appear in the sheet, the profile, the printouts and the Garmin file, following the clock. */
function NutritionControl() {
  const { state, dispatch } = useTrackContext()
  const { carbsPerHour, everyMin, saltEveryHour } = state.settings.nutrition
  const takes = useIntakes()
  return (
    <fieldset className="label-caps flex flex-wrap items-center gap-x-1.5 gap-y-2 text-[11px] sm:border-l sm:border-gray-200 sm:pl-3 text-gray-600">
      <legend className="sr-only">{t('Estrategia de hidratos')}</legend>
      <label htmlFor="carbs-per-hour">{t('Hidratos')}</label>
      <CommitInput
        id="carbs-per-hour"
        fit
        variant="field"
        inputMode="numeric"
        placeholder="60"
        title={t('Gramos de hidratos por hora; las tomas se añaden al plan según tu reloj')}
        value={carbsPerHour}
        format={(v) => (v === null ? '' : String(v))}
        parse={parseCarbsPerHour}
        invalidMessage={t('Escribe los gramos por hora, como 60')}
        onCommit={(v) => dispatch({ type: 'SET_NUTRITION', patch: { carbsPerHour: v } })}
      />
      <span aria-hidden="true" className="normal-case tracking-normal">
        {t('g/h · cada')}
      </span>
      <div className="flex">
        {INTAKE_EVERY_OPTIONS.map((m) => {
          const active = m === everyMin
          return (
            <button
              key={m}
              type="button"
              aria-pressed={active}
              aria-label={t('Una toma cada {n} minutos', { n: m })}
              onClick={() => dispatch({ type: 'SET_NUTRITION', patch: { everyMin: m } })}
              className={`${segmentClass(active)} px-2 text-xs`}
            >
              {m}
            </button>
          )
        })}
      </div>
      <span aria-hidden="true">min</span>
      <label className="ml-2 flex cursor-pointer items-center gap-1.5 whitespace-nowrap text-ink pointer-coarse:min-h-11">
        <input
          type="checkbox"
          checked={saltEveryHour}
          onChange={(e) => dispatch({ type: 'SET_NUTRITION', patch: { saltEveryHour: e.target.checked } })}
          className="h-3.5 w-3.5 rounded-none border-ink accent-ink"
        />
        {t('Sal cada hora')}
      </label>
      {takes.length > 0 && (
        <span className="ml-1 normal-case tracking-normal text-gray-500" aria-live="polite">
          {takesSummary(takes)}
        </span>
      )}
    </fieldset>
  )
}

/** "6 tomas de 30 g · 3 de sal" */
function takesSummary(takes: Intake[]): string {
  const carbs = takes.filter((take) => take.grams > 0)
  const salt = takes.filter((take) => take.salt).length
  return [
    carbs.length > 0 &&
      t(carbs.length === 1 ? '{n} toma de {g} g' : '{n} tomas de {g} g', {
        n: carbs.length,
        g: carbs[0].grams,
      }),
    salt > 0 && t('{n} de sal', { n: salt }),
  ]
    .filter(Boolean)
    .join(' · ')
}

function formatGrade(grade: number): string {
  const rounded = Math.round(grade)
  return `${rounded > 0 ? '+' : ''}${rounded} %`
}

/** Key for the grade colours: every band labelled on wide screens; on narrow ones a compact
 * strip read from "bajada" to "subida" (each swatch still names its range on hover and to
 * screen readers), so the colours are never left without a key. */
export function GradeLegend() {
  return (
    <>
      <div className="ml-1 hidden items-center gap-2 text-[11px] text-gray-500 xl:flex">
        <span className="label-caps">{t('Pendiente')}</span>
        <ul className="flex items-center gap-1.5">
          {GRADE_BANDS.map((band) => (
            <li key={band.label} className="flex items-center gap-1">
              <span
                className="h-2.5 w-2.5 rounded-sm ring-1 ring-black/5"
                style={{ background: band.color }}
              />
              {band.label}
            </li>
          ))}
        </ul>
      </div>
      <div className="flex items-center gap-1.5 text-[11px] text-gray-600 max-sm:hidden xl:hidden">
        <span>{t('bajada')}</span>
        <ul className="flex overflow-hidden rounded-sm ring-1 ring-black/5" aria-label={t('Pendiente')}>
          {GRADE_BANDS.map((band) => (
            <li
              key={band.label}
              title={band.label}
              className="h-2.5 w-3.5"
              style={{ background: band.color }}
            >
              <span className="sr-only">{band.label}</span>
            </li>
          ))}
        </ul>
        <span>{t('subida')}</span>
      </div>
    </>
  )
}

function Readout({
  label,
  value,
  title,
  className = '',
}: {
  label: string
  value: string
  /** Full word for an abbreviated label ("pend" → pendiente), read by screen readers. */
  title?: string
  className?: string
}) {
  return (
    <div className={`flex items-baseline gap-1 ${className}`}>
      <dt className="text-gray-500">
        {title ? (
          <abbr title={title} className="no-underline">
            {label}
          </abbr>
        ) : (
          label
        )}
      </dt>
      <dd>{value}</dd>
    </div>
  )
}
