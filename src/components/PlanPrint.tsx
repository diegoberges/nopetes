import { useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { formatElevation, formatPace, comparePace, PACE_COMPARISON_COLORS } from '../lib/pace'
import { formatClock } from '../lib/plan'
import { formatRowKm, milestoneText, passageText, planToText } from '../lib/planSheet'
import { buildTcxCourse, courseFileName, courseStart } from '../lib/tcx'
import { segmentGrades } from '../lib/terrain'
import { usePlan } from '../lib/usePlan'
import { usePlanSheet, type PlanSheet } from '../lib/usePlanSheet'
import { useTrackContext } from '../state/TrackContext'
import type { Track } from '../types/track'
import { ElevationPath } from './elevation/ElevationPath'
import { buildProfileScales } from './elevation/scales'
import { FEED_MARKER_STYLE } from './feedMarkers'
import { GRADE_COLOR_WINDOW_METERS } from './gradeColors'
import { Climb } from './PlanSheet'
import { ToolButton } from './ui'
import { planWeatherText } from './weatherLabels'

type PrintMode = 'sheet' | 'band'

/** Actions of the "Plan" tab: copy as text, print the A4 sheet, print a pace band. */
export function PlanActions({ split }: Readonly<{ split: number }>) {
  const sheet = usePlanSheet(split)
  const { state } = useTrackContext()
  const [printMode, setPrintMode] = useState<PrintMode | null>(null)
  const [copied, setCopied] = useState<'ok' | 'error' | null>(null)
  const plan = usePlan()

  // Render the print document first, then open the dialog; drop it once printing is done.
  useEffect(() => {
    if (!printMode) return
    const done = () => setPrintMode(null)
    window.addEventListener('afterprint', done)
    const frame = requestAnimationFrame(() => window.print())
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('afterprint', done)
    }
  }, [printMode])

  useEffect(() => {
    if (!copied) return
    const t = window.setTimeout(() => setCopied(null), 2000)
    return () => window.clearTimeout(t)
  }, [copied])

  const track = state.track
  if (!sheet || !track) return null

  async function copy() {
    if (!sheet || !track) return
    const text = planToText({
      title: track.name,
      raceStart: sheet.raceStart,
      rows: sheet.rows,
      totalDistance: track.totalDistanceMeters,
      totalGain: track.totalElevationGainMeters,
      weatherText: (_row, i) => {
        const w = sheet.rows[i].weather
        return w ? planWeatherText(w) : ''
      },
    })
    try {
      await navigator.clipboard.writeText(text)
      setCopied('ok')
    } catch {
      setCopied('error')
    }
  }

  function exportGarmin() {
    if (!sheet || !track) return
    const tcx = buildTcxCourse({
      name: track.name,
      points: track.points,
      zones: state.zones,
      markers: state.markers,
      etaAt: plan.etaAt,
      start: courseStart(sheet.raceStart),
    })
    if (!tcx) return
    const url = URL.createObjectURL(new Blob([tcx], { type: 'application/vnd.garmin.tcx+xml' }))
    const link = document.createElement('a')
    link.href = url
    link.download = courseFileName(track.name)
    link.click()
    // Revoke after the download has started (revoking at once can cancel it in some browsers).
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  return (
    <div className="ml-auto flex flex-wrap items-center justify-end gap-2">
      <span role="status" className={`text-xs ${copied === 'error' ? 'text-red-700' : 'text-green-700'}`}>
        {copied === 'ok' && 'Plan copiado: pégalo en un chat o en notas'}
        {copied === 'error' && 'No se pudo copiar: el navegador no dio permiso'}
      </span>
      <ToolButton onClick={copy} title="Copia la tabla como texto para pegarla en un chat o en notas">
        Copiar texto
      </ToolButton>
      <ToolButton onClick={() => setPrintMode('sheet')} title="Imprime o guarda en PDF la hoja completa (A4)">
        Imprimir hoja
      </ToolButton>
      <ToolButton
        onClick={() => setPrintMode('band')}
        title="Tira estrecha con km y hora de paso para recortar y llevar en la muñeca"
      >
        Imprimir pace band
      </ToolButton>
      {/* The primary action: the plan goes to the watch you race with. */}
      <ToolButton
        active
        onClick={exportGarmin}
        disabled={sheet.untimed}
        title={
          sheet.untimed
            ? 'Pon un ritmo objetivo para exportar el recorrido con horas de paso'
            : 'Descarga un recorrido .tcx con avituallamientos y zonas como puntos y tu ritmo previsto, para importarlo en Garmin Connect'
        }
      >
        Exportar a Garmin
      </ToolButton>
      {printMode &&
        createPortal(
          <div className="print-doc">
            {printMode === 'sheet' ? (
              <PrintSheet sheet={sheet} track={track} />
            ) : (
              <PrintBand sheet={sheet} track={track} />
            )}
          </div>,
          document.body,
        )}
    </div>
  )
}

function raceStartLabel(raceStart: string | null): string | null {
  if (!raceStart) return null
  const [date, time] = raceStart.split('T')
  const [y, m, d] = date.split('-')
  return `${d}/${m}/${y} · salida ${time}`
}

function PrintSheet({ sheet, track }: Readonly<{ sheet: PlanSheet; track: Track }>) {
  const { state } = useTrackContext()
  const { rows, raceStart, showWeather } = sheet
  const total = rows.at(-1)?.eta ?? null
  const totalKm = track.totalDistanceMeters / 1000
  const facts = [
    raceStartLabel(raceStart),
    `${totalKm.toFixed(2)} km`,
    `+${formatElevation(track.totalElevationGainMeters)}`,
    total === null ? null : `Tiempo estimado ${formatClock(total)}`,
    total === null ? null : `Ritmo medio ${formatPace(total / totalKm)}/km`,
    state.settings.terrainAdjust ? 'Ajustado por desnivel' : null,
  ].filter(Boolean)

  return (
    <article className="font-sans text-[10pt] text-gray-900">
      <header className="mb-3 border-b border-gray-300 pb-2">
        <h1 className="text-[16pt] leading-tight font-semibold">{track.name}</h1>
        <p className="mt-1 font-mono text-[9pt] text-gray-700 tabular-nums">{facts.join('  ·  ')}</p>
      </header>
      <PrintProfile track={track} />
      <table className="mt-3 w-full border-collapse">
        <thead className="text-left text-[8pt] text-gray-600">
          <tr className="border-b border-gray-400">
            <th className="py-1 pr-2 text-right font-normal">km</th>
            <th className="px-2 py-1 text-right font-normal">{raceStart ? 'Hora' : 'Tiempo'}</th>
            {raceStart && <th className="px-2 py-1 text-right font-normal">Acum.</th>}
            <th className="px-2 py-1 text-right font-normal">Ritmo</th>
            <th className="px-2 py-1 text-right font-normal">Desnivel</th>
            {showWeather && <th className="px-2 py-1 font-normal">Meteo</th>}
            <th className="py-1 pl-2 font-normal">Hito</th>
          </tr>
        </thead>
        <tbody className="font-mono tabular-nums">
          {rows.map((row, i) => (
            <tr key={`${row.distance}-${i}`} className="break-inside-avoid border-b border-gray-200">
              <td className="py-1 pr-2 text-right text-gray-700">{formatRowKm(row.distance)}</td>
              <td className="px-2 py-1 text-right font-semibold">{passageText(row.eta, raceStart)}</td>
              {raceStart && (
                <td className="px-2 py-1 text-right text-gray-700">
                  {row.eta === null ? '—' : formatClock(row.eta)}
                </td>
              )}
              <td className="px-2 py-1 text-right">{row.legPace === null ? '' : formatPace(row.legPace)}</td>
              <td className="px-2 py-1 text-right">
                <Climb gain={row.gain} loss={row.loss} />
              </td>
              {showWeather && (
                <td className="px-2 py-1 whitespace-nowrap">
                  {row.weather ? planWeatherText(row.weather) : '—'}
                </td>
              )}
              <td className="py-1 pl-2 font-sans">{row.milestones.map(milestoneText).join(' / ')}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </article>
  )
}

const PROFILE_W = 720
const PROFILE_H = 120

/** Small static profile for the printed sheet: terrain by grade, zones and feeds. */
function PrintProfile({ track }: Readonly<{ track: Track }>) {
  const { state } = useTrackContext()
  const scales = useMemo(
    () => buildProfileScales(track.points, track.totalDistanceMeters, PROFILE_W, PROFILE_H),
    [track],
  )
  const grades = useMemo(() => segmentGrades(track.points, GRADE_COLOR_WINDOW_METERS), [track])
  const globalPace = state.settings.globalPaceSecPerKm
  const kmTicks = scales.x.ticks(8)

  return (
    <svg viewBox={`0 0 ${PROFILE_W} ${PROFILE_H}`} className="block h-auto w-full" aria-hidden="true">
      {state.zones.map((z) => {
        const c = PACE_COMPARISON_COLORS[comparePace(z.paceSecPerKm, globalPace)]
        return (
          <rect
            key={z.id}
            x={scales.x(z.startDistanceMeters)}
            y={scales.top}
            width={Math.max(scales.x(z.endDistanceMeters) - scales.x(z.startDistanceMeters), 0)}
            height={scales.bottom - scales.top}
            fill={c.fill}
            stroke={c.border}
            strokeOpacity={0.6}
          />
        )
      })}
      <ElevationPath points={track.points} grades={grades} scales={scales} />
      {state.markers.map((m) => (
        <line
          key={m.id}
          x1={scales.x(m.distanceMeters)}
          x2={scales.x(m.distanceMeters)}
          y1={scales.top}
          y2={scales.bottom}
          stroke={FEED_MARKER_STYLE[m.type].color}
          strokeWidth={1.5}
          strokeDasharray="3 2"
        />
      ))}
      {kmTicks.map((t) => (
        <text key={t} x={scales.x(t)} y={PROFILE_H - 6} textAnchor="middle" fontSize={9} fill="#6b7280">
          {(t / 1000).toFixed(0)} km
        </text>
      ))}
    </svg>
  )
}

/** Narrow strip to cut out and wear: km, passage time and elapsed, large; feeds called out. */
function PrintBand({ sheet, track }: Readonly<{ sheet: PlanSheet; track: Track }>) {
  const { rows, raceStart } = sheet
  return (
    <article className="w-[58mm] border border-gray-900 font-sans text-gray-900">
      <header className="border-b border-gray-900 px-2 py-1.5">
        <p className="text-[9pt] leading-tight font-semibold">{track.name}</p>
        {raceStart && <p className="font-mono text-[8pt] tabular-nums">{raceStartLabel(raceStart)}</p>}
      </header>
      <table className="w-full border-collapse font-mono text-[12pt] tabular-nums">
        <tbody>
          {rows.map((row, i) => {
            const feed = row.milestones.find((m) => m.kind === 'feed')
            const zone = row.milestones.find((m) => m.kind === 'zone-start')
            return (
              <tr key={`${row.distance}-${i}`} className="break-inside-avoid border-b border-gray-300">
                <td className="py-0.5 pl-2 text-right text-[10pt]">{formatRowKm(row.distance)}</td>
                <td className="px-1.5 py-0.5 text-right font-semibold">{passageText(row.eta, raceStart)}</td>
                {raceStart && (
                  <td className="py-0.5 pr-2 text-right text-[10pt]">
                    {row.eta === null ? '' : formatClock(row.eta)}
                  </td>
                )}
                <td className="py-0.5 pr-2 font-sans text-[8pt] leading-tight">
                  {feed && feed.kind === 'feed' && FEED_MARKER_STYLE[feed.feedType].label}
                  {zone && zone.kind === 'zone-start' && ` Z ${formatPace(zone.pace)}`}
                  {row.milestones.some((m) => m.kind === 'finish') && 'Meta'}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </article>
  )
}
