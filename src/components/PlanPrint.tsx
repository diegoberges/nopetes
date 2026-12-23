import { useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { useMediaQuery } from '../lib/useMediaQuery'
import {
  PACE_COMPARISON_COLORS,
  comparePace,
  formatDecimal,
  formatElevation,
  formatPace,
  formatPaceUnit,
} from '../lib/pace'
import { hasElevation } from '../lib/geo'
import { formatClock } from '../lib/plan'
import { formatRowKm, passageText, planToText, rowMilestonesText } from '../lib/planSheet'
import { buildTcxCourse, courseFileName, courseStart } from '../lib/tcx'
import { segmentGrades } from '../lib/terrain'
import { useIntakes } from '../lib/useIntakes'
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
import { t } from '../i18n'

export type PrintMode = 'sheet' | 'band'

/** The plan on paper: renders the document into <body>, opens the print dialog and calls `onDone`
 * once it closes. It lives beside PlanActions, not in it: paper is narrower than a desktop window,
 * so printing itself swaps the actions' column for the toolbar row, and whatever they held is lost
 * before the page is drawn. `onDone` must be stable. */
export function PrintDocument({
  mode,
  split,
  onDone,
}: Readonly<{ mode: PrintMode; split: number; onDone: () => void }>) {
  const sheet = usePlanSheet(split)
  const { state } = useTrackContext()
  // Render the document first, then open the dialog; drop it once printing is done.
  useEffect(() => {
    window.addEventListener('afterprint', onDone)
    const frame = requestAnimationFrame(() => window.print())
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('afterprint', onDone)
    }
  }, [mode, onDone])
  if (!sheet || !state.track) return null
  return createPortal(
    <div className="print-doc">
      {mode === 'sheet' ? (
        <PrintSheet sheet={sheet} track={state.track} />
      ) : (
        <PrintBand sheet={sheet} track={state.track} />
      )}
    </div>,
    document.body,
  )
}

/** Actions of the "Plan" tab: copy as text, print the A4 sheet or the wrist band, export. */
const MORE_MENU_ID = 'plan-more-menu'

export function PlanActions({
  split,
  onPrint,
  column = false,
}: Readonly<{
  split: number
  onPrint: (mode: PrintMode) => void
  /** On wide screens the actions stand in their own "El plan" column beside the sheet, the
   * hi-vis export at its foot; elsewhere they sit in the toolbar row. */
  column?: boolean
}>) {
  const sheet = usePlanSheet(split)
  const { state } = useTrackContext()
  const [feedback, setFeedback] = useState<'copied' | 'copy-error' | 'garmin' | null>(null)
  const plan = usePlan()
  const intakes = useIntakes()
  const phone = useMediaQuery('(max-width: 639px)')

  useEffect(() => {
    if (!feedback) return
    const timer = window.setTimeout(() => setFeedback(null), 2500)
    return () => window.clearTimeout(timer)
  }, [feedback])

  const track = state.track
  if (!sheet || !track) return null
  const planTitle = state.planName.trim() || track.name

  async function copy() {
    if (!sheet || !track) return
    const text = planToText({
      title: planTitle,
      notes: state.planNotes,
      raceStart: sheet.raceStart,
      rows: sheet.rows,
      totalDistance: track.totalDistanceMeters,
      totalGain: hasElevation(track.points) ? track.totalElevationGainMeters : null,
      weatherText: (_row, i) => {
        const w = sheet.rows[i].weather
        return w ? planWeatherText(w) : ''
      },
    })
    try {
      await navigator.clipboard.writeText(text)
      setFeedback('copied')
    } catch {
      setFeedback('copy-error')
    }
  }

  function exportGarmin() {
    if (!sheet || !track) return
    const tcx = buildTcxCourse({
      name: planTitle,
      points: track.points,
      zones: state.zones,
      markers: state.markers,
      intakes,
      etaAt: plan.etaAt,
      start: courseStart(sheet.raceStart),
    })
    if (!tcx) return
    const url = URL.createObjectURL(new Blob([tcx], { type: 'application/vnd.garmin.tcx+xml' }))
    const link = document.createElement('a')
    link.href = url
    link.download = courseFileName(planTitle)
    link.click()
    setFeedback('garmin')
    // Revoke after the download has started (revoking at once can cancel it in some browsers).
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  const status = (
    <span
      role="status"
      aria-live="polite"
      className={`text-xs ${feedback === 'copy-error' ? 'text-tape' : 'text-ink'}`}
    >
      {feedback === 'copied' && t('Plan copiado: pégalo en un chat o en notas')}
      {feedback === 'copy-error' && t('No se pudo copiar: el navegador no dio permiso')}
      {feedback === 'garmin' && t('Archivo .tcx descargado para Garmin Connect')}
    </span>
  )
  const secondary: { label: string; hint: string; title: string; onClick: () => void }[] = [
    {
      label: t('Copiar texto'),
      hint: t('chat o notas'),
      title: t('Copia la tabla como texto para pegarla en un chat o en notas'),
      onClick: copy,
    },
    {
      label: t('Imprimir hoja'),
      hint: 'A4',
      title: t('Imprime o guarda en PDF la hoja completa (A4)'),
      onClick: () => onPrint('sheet'),
    },
    {
      label: t('Imprimir pulsera'),
      hint: t('muñeca'),
      title: t('Tira estrecha con km y hora de paso para recortar y llevar en la muñeca'),
      onClick: () => onPrint('band'),
    },
  ]

  return (
    <div
      className={
        column
          ? 'flex h-full w-64 shrink-0 flex-col border-l border-gray-200 px-5 py-4'
          : 'ml-auto flex flex-wrap items-center justify-end gap-2'
      }
    >
      {column && <h2 className="label-caps mb-2 text-[11px] text-gray-600">{t('El plan')}</h2>}
      {!column && status}
      {/* On a phone the take-away actions fold into one "Más" menu, so the sheet starts right
          under the toolbar; the export to the watch stays in view. */}
      {phone && !column && (
        <>
          <ToolButton popoverTarget={MORE_MENU_ID} aria-haspopup="menu">
            {t('Copiar / Imprimir')}
          </ToolButton>
          <div
            id={MORE_MENU_ID}
            popover="auto"
            role="menu"
            className="fixed inset-x-0 top-auto bottom-0 m-0 w-full border-t border-ink bg-white px-4 pt-2 pb-[max(1rem,env(safe-area-inset-bottom))]"
          >
            <p className="label-caps py-2 text-[11px] text-gray-600">{t('El plan')}</p>
            {secondary.map((a) => (
              <button
                key={a.label}
                type="button"
                role="menuitem"
                popoverTarget={MORE_MENU_ID}
                popoverTargetAction="hide"
                onClick={a.onClick}
                className="label-caps flex min-h-11 w-full items-center justify-between border-b border-gray-200 text-left text-xs text-ink"
              >
                {a.label}
                <span className="text-[11px] text-gray-600">{a.hint}</span>
              </button>
            ))}
          </div>
        </>
      )}
      {!(phone && !column) &&
        secondary.map((a) =>
          column ? (
            <button
              key={a.label}
              type="button"
              onClick={a.onClick}
              title={a.title}
              className="label-caps flex items-baseline justify-between border-b border-gray-200 py-3 text-left text-xs text-ink hover:text-tape focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
            >
              {a.label}
              <span className="text-[11px] text-gray-600">{a.hint}</span>
            </button>
          ) : (
            <ToolButton key={a.label} onClick={a.onClick} title={a.title}>
              {a.label}
            </ToolButton>
          ),
        )}
      {column && <div className="mt-2 min-h-5">{status}</div>}
      {/* Without a pace there are no passage times to send: say so where the eye is. */}
      {column && sheet.untimed && (
        <p className="mt-auto mb-2 text-[12px] leading-snug text-pretty text-gray-600">
          {t('Sin ritmo no hay horas de paso que exportar.')}
        </p>
      )}
      {/* The primary action: the plan goes to the watch you race with. */}
      <ToolButton
        primary
        className={column ? `${sheet.untimed ? '' : 'mt-auto'} justify-between px-4 py-3 text-sm` : ''}
        onClick={exportGarmin}
        disabled={sheet.untimed}
        title={
          sheet.untimed
            ? t('Pon un ritmo objetivo para exportar el recorrido con horas de paso')
            : t(
                'Descarga un recorrido .tcx con avituallamientos y zonas como puntos y tu ritmo previsto, para importarlo en Garmin Connect',
              )
        }
      >
        {t('Exportar a Garmin')}
        {column && (
          <svg viewBox="0 0 16 16" aria-hidden="true" className="h-3.5 w-3.5">
            <path
              d="M2.5 8h10M9 4.5 12.5 8 9 11.5"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.75}
              strokeLinecap="square"
            />
          </svg>
        )}
      </ToolButton>
    </div>
  )
}

/** "30 g + sal", "30 g" or "sal" for a carbohydrate take in the printed sheet. */
function intakeText(grams: number, salt: boolean): string {
  const parts: string[] = []
  if (grams > 0) parts.push(`${grams} g`)
  if (salt) parts.push(t('sal'))
  return parts.join(' + ')
}

function raceStartLabel(raceStart: string | null): string | null {
  if (!raceStart) return null
  const [date, time] = raceStart.split('T')
  const [y, m, d] = date.split('-')
  return `${d}/${m}/${y} · ${t('salida {time}', { time })}`
}

function PrintSheet({ sheet, track }: Readonly<{ sheet: PlanSheet; track: Track }>) {
  const { state } = useTrackContext()
  const planTitle = state.planName.trim() || track.name
  const planNotes = state.planNotes.trim()
  const { rows, raceStart, showWeather } = sheet
  const total = rows.at(-1)?.eta ?? null
  const totalKm = track.totalDistanceMeters / 1000
  const facts = [
    raceStartLabel(raceStart),
    `${formatDecimal(totalKm, 1)} km`,
    hasElevation(track.points) ? `+${formatElevation(track.totalElevationGainMeters)}` : null,
    total === null ? null : t('Tiempo estimado {time}', { time: formatClock(total) }),
    total === null ? null : t('Ritmo medio {pace}', { pace: formatPaceUnit(total / totalKm) }),
    state.settings.terrainAdjust ? t('Ajustado por desnivel') : null,
  ].filter(Boolean)

  return (
    <article className="font-sans text-[10pt] text-ink">
      <header className="mb-3 border-b border-ink pb-2">
        <h1 className="label-caps text-[16pt] leading-tight tracking-[0.04em] text-ink">{planTitle}</h1>
        <p className="mt-1 font-mono text-[9pt] text-gray-700 tabular-nums">{facts.join('  ·  ')}</p>
        {planNotes && (
          <p className="mt-2 whitespace-pre-line border-t border-gray-200 pt-1.5 text-[9pt] leading-snug text-ink">
            <span className="label-caps mr-1.5 text-[8.5pt] text-gray-600">{t('Notas')}:</span>
            {planNotes}
          </p>
        )}
      </header>
      <PrintProfile track={track} />
      <table className="mt-3 w-full border-collapse">
        <thead className="label-caps text-left text-[8pt] text-gray-600">
          <tr className="border-b border-ink">
            <th className="py-1 pr-2 text-right font-semibold">km</th>
            <th className="px-2 py-1 text-right font-semibold">{raceStart ? t('Hora') : t('Tiempo')}</th>
            <th className="px-2 py-1 font-semibold">{t('Hito')}</th>
            {raceStart && <th className="px-2 py-1 text-right font-semibold">{t('Acum.')}</th>}
            <th className="px-2 py-1 text-right font-semibold">{t('Ritmo')}</th>
            <th className="px-2 py-1 text-right font-semibold">{t('Desnivel')}</th>
            {showWeather && <th className="py-1 pl-2 font-semibold">{t('Meteo')}</th>}
          </tr>
        </thead>
        <tbody className="font-mono tabular-nums">
          {rows.map((row, i) => (
            <tr key={`${row.distance}-${i}`} className="break-inside-avoid border-b border-gray-200">
              <td className="py-1 pr-2 text-right text-gray-700">{formatRowKm(row.distance)}</td>
              <td className="px-2 py-1 text-right font-semibold text-ink">
                {passageText(row.eta, raceStart)}
              </td>
              <td className="px-2 py-1 font-sans text-ink">{rowMilestonesText(row)}</td>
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
                <td className="py-1 pl-2 whitespace-nowrap">
                  {row.weather ? planWeatherText(row.weather) : '—'}
                </td>
              )}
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
      {kmTicks.map((tick) => (
        <text key={tick} x={scales.x(tick)} y={PROFILE_H - 6} textAnchor="middle" fontSize={9} fill="#6f6e68">
          {(tick / 1000).toFixed(0)} km
        </text>
      ))}
    </svg>
  )
}

/** Narrow strip to cut out and wear: km, passage time and elapsed, large; feeds called out. */
function PrintBand({ sheet, track }: Readonly<{ sheet: PlanSheet; track: Track }>) {
  const { state } = useTrackContext()
  const planTitle = state.planName.trim() || track.name
  const { rows, raceStart } = sheet
  return (
    <article className="w-[58mm] border border-gray-900 font-sans text-gray-900">
      <header className="border-b border-gray-900 px-2 py-1.5">
        <p className="text-[9pt] leading-tight font-semibold">{planTitle}</p>
        {raceStart && <p className="font-mono text-[8pt] tabular-nums">{raceStartLabel(raceStart)}</p>}
      </header>
      <table className="w-full border-collapse font-mono text-[12pt] tabular-nums">
        <tbody>
          {rows.map((row, i) => {
            const feed = row.milestones.find((m) => m.kind === 'feed')
            const zone = row.milestones.find((m) => m.kind === 'zone-start')
            const take = row.milestones.find((m) => m.kind === 'intake')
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
                  {feed?.kind === 'feed' && FEED_MARKER_STYLE[feed.feedType].label}
                  {zone?.kind === 'zone-start' && ` Z ${formatPaceUnit(zone.pace)}`}
                  {take?.kind === 'intake' && ` ${intakeText(take.grams, take.salt)}`}
                  {row.milestones.some((m) => m.kind === 'finish') && t('Meta')}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </article>
  )
}
