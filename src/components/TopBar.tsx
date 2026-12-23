import { useState } from 'react'
import { Spinner } from 'flowbite-react'
import { t } from '../i18n'
import {
  formatDistance,
  formatElevation,
  formatPace,
  formatPaceUnit,
  isPlausiblePace,
  paceInputMessage,
  parseDuration,
  parsePaceInput,
  parseTimeOfDay,
} from '../lib/pace'
import { formatClock, paceForTotalTime } from '../lib/plan'
import { hasElevation } from '../lib/geo'
import { usePlan } from '../lib/usePlan'
import { usePlans, type SaveStatus } from '../state/PlansContext'
import { useStrava } from '../state/StravaContext'
import { useTrackContext } from '../state/TrackContext'
import { useWeather, type WeatherContextValue } from '../state/WeatherContext'
import { CommitInput } from './CommitInput'
import { SegmentDisplay } from './SegmentDisplay'
import { FIELD_VARIANT, actionUnderlineClass, fieldClass } from './fieldStyles'
import { StravaAccount } from './StravaAccount'
import { ToolButton } from './ui'

/** With a route, Strava steps back on narrow screens; with the import panel open and no route, it hides. */
function stravaSlotVisibility(hasTrack: boolean, importPanelOpen: boolean): string {
  if (hasTrack) return 'max-md:hidden'
  return importPanelOpen ? 'hidden' : ''
}

export function TopBar() {
  const { state, dispatch } = useTrackContext()
  const { status: stravaStatus } = useStrava()
  const { plans, activePlanId, saveStatus, recentlySaved, saveError, drawerOpen, setDrawerOpen, saveNow } =
    usePlans()
  const track = state.track
  const displayName = state.planName.trim() || track?.name || ''
  const activeCount = plans.filter((p) => !p.archivedAt).length
  const globalPace = state.settings.globalPaceSecPerKm

  const { etaAt } = usePlan()
  const totalSeconds = track ? etaAt(track.totalDistanceMeters) : null
  const [editing, setEditing] = useState(false)
  // The line under the figures where a field's error opens (see CommitInput's messageSlot).
  const [messageSlot, setMessageSlot] = useState<HTMLDivElement | null>(null)
  const togglePanel = () => dispatch({ type: 'SET_IMPORT_PANEL_OPEN', open: !state.ui.importPanelOpen })

  return (
    // The race's figure strip: the route's name, then each figure in its own ruled cell, the
    // finish time on the hi-vis cell. Up to a tablet the name sits on its own row above the cells,
    // which would otherwise squeeze it down to a letter.
    <header className="flex shrink-0 flex-wrap items-stretch border-b border-ink bg-board">
      <div
        className={`flex min-h-16 min-w-0 flex-1 items-center gap-4 px-4 sm:px-6 ${track ? 'max-lg:basis-full' : 'sm:flex-none sm:pr-0'}`}
      >
        {track ? (
          <h1 className="min-w-0 max-w-full">
            <CommitInput
              fit
              variant="display"
              aria-label={t('Nombre del plan')}
              title={t('Editar nombre del plan')}
              placeholder={track.name}
              maxLength={200}
              value={displayName}
              format={(v) => v}
              parse={(text) => text.trim() || track.name}
              invalidMessage=""
              onCommit={(name) => dispatch({ type: 'SET_PLAN_NAME', name })}
              className="max-w-full"
            />
          </h1>
        ) : (
          <h1 className="label-caps line-clamp-2 min-w-0 text-xl leading-tight tracking-[0.04em] text-balance text-ink">
            No Petes
          </h1>
        )}
        {/* Quiet inline links for route & saved plans, matching the top bar's restrained chrome. */}
        <div className="flex shrink-0 flex-wrap items-center gap-3.5">
          {stravaStatus === 'connected' && (
            <button
              type="button"
              aria-expanded={drawerOpen}
              aria-controls="plans-drawer"
              aria-haspopup="dialog"
              data-plans-opener
              onClick={() => setDrawerOpen(!drawerOpen)}
              className="group label-caps shrink-0 text-[11px] text-ink pointer-coarse:py-3.5 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink"
            >
              <span className={actionUnderlineClass(drawerOpen)}>
                {t('Mis planes')}
                {activeCount > 0 ? ` (${activeCount})` : ''}
              </span>
            </button>
          )}
          {track && (
            <button
              type="button"
              aria-expanded={state.ui.importPanelOpen}
              aria-haspopup="dialog"
              onClick={togglePanel}
              data-import-opener
              // While its panel is open the underline becomes barrier tape: the active mark.
              // The underline sits on the words, not the (taller, on touch) button's edge.
              className="group label-caps shrink-0 text-[11px] text-ink pointer-coarse:py-3.5 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink"
            >
              <span className={actionUnderlineClass(state.ui.importPanelOpen)}>{t('Cambiar ruta')}</span>
            </button>
          )}
          {track && stravaStatus === 'connected' && (
            <SaveControl
              isSavedPlan={Boolean(activePlanId)}
              saveStatus={saveStatus}
              recentlySaved={recentlySaved}
              saveError={saveError}
              onSave={() => void saveNow()}
              onResolveConflict={() => setDrawerOpen(true)}
            />
          )}
        </div>
        {/* Before a route the one "Importar ruta" lives in the first steps, under the map. */}
      </div>
      {/* Before a route the name stands alone, so a line says what the app is for: beside it
          after a rule on a wide screen, on its own row under it on a phone (clear of Strava). */}
      {!track && (
        <p className="min-w-0 self-center text-[13px] leading-snug text-pretty text-gray-700 max-sm:order-last max-sm:basis-full max-sm:px-4 max-sm:pb-3 sm:mt-1.5 sm:ml-1 sm:flex-1 sm:border-l sm:border-gray-200 sm:pl-5">
          {t('Tu plan de carrera kilómetro a kilómetro: ritmo por desnivel, avituallamientos y meteo.')}
        </p>
      )}

      {track && (
        <dl className="flex flex-wrap items-stretch max-lg:border-t max-lg:border-gray-200 max-sm:w-full max-lg:flex-1">
          <Cell label={t('Distancia')} className="hidden xl:flex">
            <Figure value={formatDistance(track.totalDistanceMeters)} />
          </Cell>
          <Cell label={t('Desnivel +')} className="hidden xl:flex">
            {hasElevation(track.points) ? (
              <Figure value={formatElevation(track.totalElevationGainMeters)} />
            ) : (
              <p className="pt-1 text-xs text-gray-600">{t('sin datos')}</p>
            )}
          </Cell>
          {/* On a phone the plan is read: pace and start fold into a one-line summary next to
              the finish time, and open to edit. */}
          <PlanSummary open={editing} onToggle={() => setEditing(!editing)} />
          <Cell label={t('Ritmo objetivo')} htmlFor="global-pace" className={editing ? '' : 'max-sm:hidden'}>
            {/* The unit beside the figure: a bare "8:30" next to clock times reads as one. */}
            <span className="flex items-baseline gap-0.5">
              <CommitInput
                id="global-pace"
                fit
                placeholder="m:ss"
                value={globalPace}
                format={(v) => (v === null ? '' : formatPace(v))}
                parse={(text) => (text.trim() === '' ? null : parsePaceInput(text))}
                invalidMessage={paceInputMessage}
                messageSlot={messageSlot}
                messageLabel={t('Ritmo objetivo')}
                onCommit={(sec) => dispatch({ type: 'SET_GLOBAL_PACE', paceSecPerKm: sec })}
              />
              <span aria-hidden="true" className="label-caps text-[11px] text-gray-600">
                /km
              </span>
            </span>
          </Cell>
          <RaceStartField className={editing ? '' : 'max-sm:hidden'} messageSlot={messageSlot} />
          <TotalTimeField totalSeconds={totalSeconds} messageSlot={messageSlot} />
        </dl>
      )}

      {/* With a route, Strava steps back (hidden on a phone); with the import panel open and no
          route yet, it hides so the panel is the only place asking. */}
      <div
        className={`flex items-center gap-4 px-4 sm:border-l sm:border-gray-200 sm:px-6 ${track ? 'max-lg:border-t' : ''} ${stravaSlotVisibility(
          Boolean(track),
          state.ui.importPanelOpen,
        )}`}
      >
        <StravaAccount />
      </div>
      {/* A field's error opens its own line under the figures, so it never covers a value or
          the map's controls; empty (and taking no room) otherwise. */}
      <div
        ref={setMessageSlot}
        className="basis-full border-t border-gray-200 px-4 py-1.5 empty:hidden sm:px-6"
      />
    </header>
  )
}

/** Transient save indicator in the header: silent when synced, shows a spinner while saving
 * and a brief "Guardado" confirmation that fades away after 2s. */
function SaveControl({
  isSavedPlan,
  saveStatus,
  recentlySaved,
  saveError,
  onSave,
  onResolveConflict,
}: Readonly<{
  isSavedPlan: boolean
  saveStatus: SaveStatus
  recentlySaved: boolean
  saveError: string | null
  onSave: () => void
  onResolveConflict: () => void
}>) {
  if (saveStatus === 'conflict') {
    return (
      <span role="status" aria-live="assertive">
        <button
          type="button"
          onClick={onResolveConflict}
          title={saveError ?? undefined}
          className="group label-caps text-[11px] text-tape hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink"
        >
          <span className={actionUnderlineClass(false, { danger: true })}>
            {t('Conflicto')} · {t('Resolver')}
          </span>
        </button>
      </span>
    )
  }
  if (saveStatus === 'error') {
    return (
      <span role="status" aria-live="assertive">
        <button
          type="button"
          onClick={onSave}
          title={saveError ?? undefined}
          className="group label-caps text-[11px] text-tape hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink"
        >
          <span className={actionUnderlineClass(false, { danger: true })}>
            {t('Error al guardar')} · {t('Reintentar')}
          </span>
        </button>
      </span>
    )
  }
  if (!isSavedPlan) {
    return (
      <ToolButton className="border-ink" disabled={saveStatus === 'saving'} onClick={onSave}>
        {saveStatus === 'saving' ? (
          <>
            <Spinner size="xs" /> {t('Guardando…')}
          </>
        ) : (
          t('Guardar plan')
        )}
      </ToolButton>
    )
  }
  if (saveStatus === 'saving') {
    return (
      <span
        role="status"
        aria-live="polite"
        className="label-caps inline-flex items-center gap-1.5 text-[11px] text-gray-500"
      >
        <Spinner size="xs" /> {t('Guardando…')}
      </span>
    )
  }
  if (saveStatus === 'dirty') {
    return (
      <ToolButton onClick={onSave} title={t('Guardar cambios ahora')}>
        {t('Guardar')}
      </ToolButton>
    )
  }
  if (recentlySaved) {
    return (
      <span role="status" aria-live="polite" className="label-caps text-[11px] text-ink">
        {t('Guardado')}
      </span>
    )
  }
  return null
}

/** Phone only: "6:00/km · 06/12 09:00" beside the finish time; a tap opens the pace and start
 * fields below, another folds them again. */
function PlanSummary({ open, onToggle }: Readonly<{ open: boolean; onToggle: () => void }>) {
  const { state } = useTrackContext()
  const { globalPaceSecPerKm: pace, raceDate, raceTime } = state.settings
  const date = raceDate ? `${raceDate.slice(8, 10)}/${raceDate.slice(5, 7)}` : null
  const parts = [
    pace === null ? t('sin ritmo') : formatPaceUnit(pace),
    [date, raceTime].filter(Boolean).join(' ') || t('sin salida'),
  ]
  return (
    <div
      className={`flex items-center border-l border-gray-200 px-4 sm:hidden ${open ? 'order-last' : 'flex-1'}`}
    >
      <button
        type="button"
        aria-expanded={open}
        onClick={onToggle}
        className="label-caps flex min-h-11 w-full items-center justify-between gap-2 text-left text-[11px] text-ink"
      >
        {!open && (
          <span className="font-mono text-sm font-semibold whitespace-nowrap normal-case tracking-normal">
            {parts.join(' · ')}
          </span>
        )}
        <span className="text-gray-600">{open ? t('Listo') : t('Editar')}</span>
      </button>
    </div>
  )
}

/** One ruled cell of the figure strip: a small-caps label over its figure. */
function Cell({
  label,
  htmlFor,
  extra,
  className = '',
  children,
}: Readonly<{
  label: string
  htmlFor?: string
  /** Shown after the label (e.g. the weather source next to "Salida"). */
  extra?: React.ReactNode
  className?: string
  children: React.ReactNode
}>) {
  return (
    <div
      className={`flex flex-col justify-center gap-0.5 border-l border-gray-200 px-4 py-2 sm:px-5 ${className}`}
    >
      <dt className="label-caps flex items-baseline gap-1.5 text-[11px] text-gray-600">
        {htmlFor ? <label htmlFor={htmlFor}>{label}</label> : label}
        {extra}
      </dt>
      <dd>{children}</dd>
    </div>
  )
}

function Figure({ value }: Readonly<{ value: string }>) {
  const [num, unit] = value.split(' ')
  return (
    <p className="font-mono text-lg leading-tight font-semibold text-ink">
      {num}
      {unit && <span className="ml-0.5 text-xs font-medium text-gray-600 uppercase">{unit}</span>}
    </p>
  )
}

/** The finish time, editable: typing a total sets the target pace that gives it (zones keep
 * their own pace), the same way typing a pace updates the total. */
function TotalTimeField({
  totalSeconds,
  messageSlot,
}: Readonly<{
  totalSeconds: number | null
  messageSlot: HTMLElement | null
}>) {
  const { state, dispatch } = useTrackContext()
  const track = state.track
  if (!track) return null
  const total = track.totalDistanceMeters

  function parse(text: string): number | null | undefined {
    if (text.trim() === '') return null
    const seconds = parseDuration(text, total)
    if (seconds === undefined) return undefined
    const pace = paceForTotalTime(seconds, state.zones, total)
    return pace !== null && isPlausiblePace(pace) ? pace : undefined
  }

  function invalidMessage(text: string): string {
    const seconds = parseDuration(text, total)
    if (seconds === undefined) return t('Escribe h:mm:ss, como 1:45:00, o los minutos, como 95')
    const pace = paceForTotalTime(seconds, state.zones, total)
    if (pace !== null) {
      return state.zones.length > 0
        ? t('Fuera de las zonas saldría a {pace}: ajusta el tiempo o las zonas', {
            pace: formatPaceUnit(pace),
          })
        : t('Ese tiempo sale a {pace}: escribe uno posible', { pace: formatPaceUnit(pace) })
    }
    return state.zones.length > 0
      ? t('Las zonas ya suman más tiempo: ajusta sus ritmos')
      : t('Ese tiempo no es posible')
  }

  return (
    // The finish clock: the number you came for, in LED red on an ink panel. First on a phone.
    <div className="flex flex-col justify-center bg-ink px-4 py-1 max-sm:order-first sm:px-5">
      <dt className="label-caps text-[11px] text-board/70">
        <label htmlFor="total-time">{t('Tiempo total')}</label>
      </dt>
      <dd>
        <CommitInput
          id="total-time"
          variant="clock"
          messageSlot={messageSlot}
          messageLabel={t('Tiempo total')}
          display={(text) => <SegmentDisplay text={text || '-:--:--'} />}
          title={t('Escribe el tiempo que quieres hacer y se calcula el ritmo objetivo')}
          fit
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

/** Race start: date from the calendar, time typed by hand. Needed to know when you pass
 * each km, and so to look up the expected weather along the route. */
function RaceStartField({
  className = '',
  messageSlot,
}: Readonly<{
  className?: string
  messageSlot: HTMLElement | null
}>) {
  const { state, dispatch } = useTrackContext()
  const weather = useWeather()
  const { raceDate, raceTime } = state.settings

  const status = weatherStatusLabel(weather, Boolean(raceDate && !raceTime))

  return (
    <Cell
      className={className}
      label={t('Salida')}
      htmlFor="race-date"
      extra={
        <>
          {status && (
            <span className={`normal-case ${status.className}`} title={status.title}>
              · {status.text}
            </span>
          )}
          {weather.status === 'error' && (
            <button
              type="button"
              onClick={weather.retry}
              title={weather.error ?? undefined}
              className="normal-case underline underline-offset-2 hover:text-ink"
            >
              {t('reintentar')}
            </button>
          )}
        </>
      }
    >
      <div className="flex items-end gap-3">
        {/* Fitted like the other figures: an invisible copy of the date in the same type sets the
            width, so the dotted rule runs exactly under "06/12/2026". */}
        <span className="relative inline-block">
          <span
            aria-hidden="true"
            className={`invisible block border-b-[1.5px] pr-1 pb-0.5 whitespace-pre ${FIELD_VARIANT.figure}`}
          >
            {raceDate
              ? `${raceDate.slice(8, 10)}/${raceDate.slice(5, 7)}/${raceDate.slice(0, 4)}`
              : t('dd/mm/aaaa')}
          </span>
          <input
            id="race-date"
            type="date"
            aria-label={t('Fecha de la carrera')}
            value={raceDate ?? ''}
            onChange={(e) => dispatch({ type: 'SET_RACE_DATE', raceDate: e.target.value || null })}
            // The calendar glyph is hidden (index.css): a click on the field opens the picker.
            onClick={(e) => e.currentTarget.showPicker?.()}
            // On top of the copy, the same size: the date input's own (wider) width never counts.
            // Empty, its dd/mm/aaaa is a placeholder: grey like the m:ss and hh:mm hints beside it.
            className={`${fieldClass('figure')} absolute inset-0 ${raceDate ? '' : 'font-normal! text-gray-500! focus:text-ink!'}`}
          />
        </span>
        <CommitInput
          aria-label={t('Hora de salida (HH:MM)')}
          inputMode="numeric"
          placeholder="hh:mm"
          fit
          value={raceTime}
          format={(v) => v ?? ''}
          parse={(text) => (text.trim() === '' ? null : parseTimeOfDay(text))}
          invalidMessage={t('Usa HH:MM, como 08:30')}
          messageSlot={messageSlot}
          messageLabel={t('Hora de salida')}
          onCommit={(time) => dispatch({ type: 'SET_RACE_TIME', raceTime: time })}
        />
      </div>
    </Cell>
  )
}

interface StatusLabel {
  text: string
  title?: string
  className: string
}

/** Short note next to "Salida" telling where the weather numbers come from (or why not). */
function weatherStatusLabel(weather: WeatherContextValue, missingTime: boolean): StatusLabel | null {
  if (weather.status === 'loading') return { text: t('cargando tiempo…'), className: 'text-gray-500' }
  if (weather.status === 'error') {
    return { text: t('sin tiempo'), title: weather.error ?? undefined, className: 'text-tape' }
  }
  if (weather.status === 'ready' && weather.data) {
    const { source, years = [] } = weather.data
    if (source === 'forecast') {
      return {
        text: t('previsión'),
        title: t('Previsión de Open-Meteo'),
        className: 'text-ink',
      }
    }
    if (source === 'archive') {
      return {
        text: t('tiempo real'),
        title: t('Tiempo registrado ese día (Open-Meteo)'),
        className: 'text-gray-500',
      }
    }
    return {
      text: t('media {from}–{to}', { from: Math.min(...years), to: Math.max(...years) }),
      title: t(
        'Aún no hay previsión para esa fecha: estimación con la media del mismo día en años anteriores',
      ),
      className: 'text-gray-600 italic',
    }
  }
  if (missingTime) return { text: t('falta la hora'), className: 'text-tape' }
  return null
}
