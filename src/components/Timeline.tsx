import { useMemo, useRef, useState } from 'react'
import { formatElevation, formatPace } from '../lib/pace'
import { formatClock } from '../lib/plan'
import { usePlan } from '../lib/usePlan'
import { findNearestIndexByDistance } from '../lib/geo'
import { segmentGrades } from '../lib/terrain'
import { usePointInfo } from '../lib/usePointInfo'
import { useWindAlongRoute } from '../lib/useWindAlongRoute'
import { useElementSize } from '../lib/useElementSize'
import { zoneRangeFromDrag } from '../lib/zones'
import { useTrackContext } from '../state/TrackContext'
import { raceStartOf } from '../state/trackReducer'
import type { TimelineTool } from '../types/track'
import { AxesGrid } from './elevation/AxesGrid'
import { ElevationPath } from './elevation/ElevationPath'
import { HoverCrosshair } from './elevation/HoverCrosshair'
import { MarkerPins } from './elevation/MarkerPins'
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
import { ToolButton } from './ui'
import { WindArrow } from './WeatherBits'
import { RELATIVE_WIND_COLOR, RELATIVE_WIND_LABEL } from './weatherLabels'

/** 6:00/km, used for new zones until the user sets a target pace. */
const FALLBACK_ZONE_PACE_SEC_PER_KM = 360

const SECTION_CLASS = 'flex h-[clamp(220px,34vh,340px)] shrink-0 flex-col border-t border-gray-200 bg-white'

const TOOL_HINTS: Record<TimelineTool, string> = {
  zone: 'Arrastra sobre el perfil para marcar la zona (o haz clic para 1 km)',
  food: 'Haz clic en el perfil para colocar la comida',
  drink: 'Haz clic en el perfil para colocar el agua',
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

  const wind = useWindAlongRoute()
  const plan = usePlan()
  const raceStart = raceStartOf(state.settings)
  const laneHeight = wind.length > 0 ? WIND_LANE_HEIGHT : 0
  const scales = useMemo(() => {
    if (!track || width <= 0 || height <= 0) return null
    return buildProfileScales(track.points, track.totalDistanceMeters, width, height, laneHeight)
  }, [track, width, height, laneHeight])
  const grades = useMemo(() => (track ? segmentGrades(track.points, GRADE_COLOR_WINDOW_METERS) : []), [track])

  if (!track) {
    return (
      <section className={`${SECTION_CLASS} items-center justify-center px-4 text-center`}>
        <p className="text-sm text-gray-400">
          Aquí verás el perfil de la ruta. Usa <span className="font-medium">Importar ruta</span> (arriba a la
          derecha) para cargar un GPX o una de tus rutas de Strava.
        </p>
      </section>
    )
  }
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
    }
  }

  function handlePointerMove(e: React.PointerEvent<SVGSVGElement>) {
    const distance = distanceAt(e.clientX)
    dispatch({ type: 'SET_HOVER_DISTANCE', distanceMeters: distance })
    if (draft) setDraft({ ...draft, current: distance })
  }

  function handlePointerUp() {
    if (!draft) return
    const range = zoneRangeFromDrag(state.zones, draft.anchor, draft.current, total)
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
    <section className={SECTION_CLASS}>
      <div className="flex min-h-11 flex-wrap items-center gap-2 px-3 py-1.5">
        <BandTabs view={view} onChange={showView} />
        {view === 'plan' ? (
          <>
            <SplitSelector value={split} onChange={setSplit} />
            <PlanActions split={split} />
          </>
        ) : (
          <>
            <ToolButton toggle active={tool === 'zone'} onClick={() => toggleTool('zone')}>
              <span className="inline-block h-2.5 w-2.5 rounded-sm border border-current opacity-60" /> Zona
              de ritmo
            </ToolButton>
            {(['food', 'drink'] as const).map((type) => (
              <ToolButton key={type} toggle active={tool === type} onClick={() => toggleTool(type)}>
                {FEED_MARKER_STYLE[type].glyph} {FEED_MARKER_STYLE[type].label}
              </ToolButton>
            ))}
            <label
              className="ml-1 flex cursor-pointer items-center gap-1.5 text-xs text-gray-600"
              title="Reparte el tiempo de cada tramo según la pendiente: más lento subiendo, más rápido bajando. El tiempo total no cambia."
            >
              <input
                type="checkbox"
                className="h-3.5 w-3.5 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                checked={state.settings.terrainAdjust}
                onChange={(e) => dispatch({ type: 'SET_TERRAIN_ADJUST', enabled: e.target.checked })}
              />
              Ajustar por desnivel
            </label>
            {tool ? (
              <p className="ml-1 hidden text-xs text-gray-500 sm:block">{`${TOOL_HINTS[tool]} · Esc para cancelar`}</p>
            ) : (
              <GradeLegend />
            )}
            <HoverReadout grades={grades} />
          </>
        )}
      </div>

      {view === 'plan' && (
        <div
          id="band-panel-plan"
          role="tabpanel"
          aria-labelledby="band-tab-plan"
          className="flex min-h-0 flex-1 flex-col"
        >
          <PlanSheetTable split={split} />
        </div>
      )}
      {/* The profile stays mounted (hidden) on the Plan tab so its size observer keeps working. */}
      <div
        ref={containerRef}
        id="band-panel-profile"
        role="tabpanel"
        aria-labelledby="band-tab-profile"
        hidden={view !== 'profile'}
        className="relative min-h-0 flex-1"
      >
        {scales && (
          <svg
            ref={svgRef}
            width={width}
            height={height}
            className={`absolute inset-0 touch-none select-none ${tool ? 'cursor-crosshair' : ''}`}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerLeave={() => dispatch({ type: 'SET_HOVER_DISTANCE', distanceMeters: null })}
          >
            <AxesGrid scales={scales} />
            <ZoneBands scales={scales} />
            <ElevationPath points={track.points} grades={grades} scales={scales} />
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
                className="pointer-events-none fill-blue-500/20 stroke-blue-600"
                strokeDasharray="4 3"
              />
            )}
            <WindLane points={wind} scales={scales} total={total} />
            <MarkerPins scales={scales} />
            <HoverCrosshair
              points={track.points}
              hoverDistanceMeters={state.hoverDistanceMeters}
              scales={scales}
            />
          </svg>
        )}
      </div>
    </section>
  )
}

/** Live readout for the hovered point: where you are, how high, when you'll get there, at
 * what pace and (with a race start) the expected weather. */
function HoverReadout({ grades }: Readonly<{ grades: number[] }>) {
  const { state } = useTrackContext()
  const info = usePointInfo(state.hoverDistanceMeters)
  const points = state.track?.points
  if (!info) {
    return (
      <p className="ml-auto hidden text-xs text-gray-500 2xl:block">
        Pasa el ratón por el perfil o el mapa para ver km, altitud, paso y tiempo
      </p>
    )
  }

  const w = info.weather
  return (
    <dl className="ml-auto flex flex-wrap items-center gap-x-4 font-mono text-xs tabular-nums text-gray-600">
      <Readout label="km" value={(info.distance / 1000).toFixed(2)} />
      <Readout label="alt" value={formatElevation(info.elevation)} />
      {points && grades.length > 0 && (
        <Readout
          label="pend"
          value={formatGrade(grades[findNearestIndexByDistance(points, info.distance)])}
        />
      )}
      <Readout label="paso" value={info.eta !== null ? formatClock(info.eta) : '—'} />
      <Readout label="ritmo" value={info.pace !== null ? `${formatPace(info.pace)}/km` : '—'} />
      {w && (
        <>
          <Readout label="temp" value={`${Math.round(w.temperature)}°C`} />
          <Readout label="hum" value={`${Math.round(w.humidity)}%`} />
          <div className="flex items-center gap-1">
            <dt className="sr-only">viento</dt>
            <WindArrow from={w.windFrom} className="h-3 w-3" />
            <dd>
              {Math.round(w.windSpeed)} km/h
              {w.relative && (
                <span className={`ml-1 font-sans ${RELATIVE_WIND_COLOR[w.relative]}`}>
                  {RELATIVE_WIND_LABEL[w.relative]}
                </span>
              )}
            </dd>
          </div>
        </>
      )}
    </dl>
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
  { id: 'profile', label: 'Perfil' },
  { id: 'plan', label: 'Plan' },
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
      aria-label="Vista de la banda inferior"
      onKeyDown={onKeyDown}
      className="mr-2 flex rounded-md border border-gray-200 bg-white p-0.5"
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
            className={`rounded px-3 py-1 text-xs font-medium focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-blue-600 ${
              active ? 'bg-gray-900 text-white' : 'text-gray-600 hover:text-gray-900'
            }`}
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
    <fieldset className="flex items-center gap-2 text-xs text-gray-600">
      <legend className="sr-only">Intervalo de parciales</legend>
      <span aria-hidden="true">Parciales cada</span>
      <div className="flex rounded-md border border-gray-200 bg-white p-0.5">
        {SPLIT_OPTIONS.map((m) => {
          const active = m === value
          return (
            <button
              key={m}
              type="button"
              aria-pressed={active}
              aria-label={`Parciales cada ${m / 1000} km`}
              onClick={() => onChange(m)}
              className={`rounded px-2 py-0.5 font-mono font-medium tabular-nums focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-blue-600 ${
                active ? 'bg-gray-900 text-white' : 'text-gray-600 hover:text-gray-900'
              }`}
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

function formatGrade(grade: number): string {
  const rounded = Math.round(grade)
  return `${rounded > 0 ? '+' : ''}${rounded} %`
}

/** Key for the profile's grade colours; sits where the tool hint goes when no tool is armed. */
function GradeLegend() {
  return (
    <div className="ml-1 hidden items-center gap-2 text-[11px] text-gray-500 lg:flex">
      <span>Pendiente</span>
      <ul className="flex items-center gap-1.5">
        {GRADE_BANDS.map((band) => (
          <li key={band.label} className="flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-sm ring-1 ring-black/5" style={{ background: band.color }} />
            {band.label}
          </li>
        ))}
      </ul>
    </div>
  )
}

function Readout({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline gap-1">
      <dt className="text-gray-400">{label}</dt>
      <dd>{value}</dd>
    </div>
  )
}
