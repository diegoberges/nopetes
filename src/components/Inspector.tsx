import { createPortal } from 'react-dom'
import { useMediaQuery } from '../lib/useMediaQuery'
import { useEffect, useId, useRef, type ReactNode } from 'react'
import {
  PACE_COMPARISON_COLORS,
  comparePace,
  formatKm,
  formatKmShort,
  formatPace,
  formatPaceUnit,
  parseKm,
  paceInputMessage,
  parsePaceInput,
} from '../lib/pace'
import { formatClock } from '../lib/plan'
import { formatRowKm, passageText, waterSourceParts } from '../lib/planSheet'
import { poiLabel } from '../lib/pois'
import { usePlan } from '../lib/usePlan'
import { usePois } from '../lib/usePois'
import { MIN_ZONE_LENGTH_METERS } from '../lib/zones'
import { useTrackContext } from '../state/TrackContext'
import { raceStartOf } from '../state/trackReducer'
import type { FeedMarker, PaceZone } from '../types/track'
import { CommitInput } from './CommitInput'
import { fieldClass, segmentClass } from './fieldStyles'
import { FEED_MARKER_STYLE } from './feedMarkers'
import { CloseButton, FeedIcon, WaterSourceIcon } from './icons'
import { useMoreBelow } from './useMoreBelow'
import { rich, t } from '../i18n'

const COMPARISON_TEXT = {
  faster: t('Más rápido que el objetivo'),
  slower: t('Más lento que el objetivo'),
  even: t('Al ritmo objetivo'),
  unknown: t('Sin ritmo objetivo'),
} as const

/** Floating panel over the map to edit whatever is selected on the timeline or map. */
export function Inspector() {
  const { state } = useTrackContext()
  const sel = state.ui.selection
  if (!sel || !state.track) return null

  if (sel.kind === 'zone') {
    const zones = state.zones.toSorted((a, b) => a.startDistanceMeters - b.startDistanceMeters)
    const index = zones.findIndex((z) => z.id === sel.id)
    if (index === -1) return null
    return (
      <ZoneInspector
        key={sel.id}
        zone={zones[index]}
        isNew={sel.isNew}
        lowerBound={zones[index - 1]?.endDistanceMeters ?? 0}
        upperBound={zones[index + 1]?.startDistanceMeters ?? state.track.totalDistanceMeters}
      />
    )
  }

  if (sel.kind === 'poi') return <WaterSourceInspector key={sel.id} id={sel.id} />

  const marker = state.markers.find((m) => m.id === sel.id)
  return marker ? <MarkerInspector key={sel.id} marker={marker} /> : null
}

/** The inspector: a floating panel over the map's top-right corner on desktop, a sheet docked
 * to the bottom of the screen on a phone (over the band, with close and delete within reach). */
function Panel({
  title,
  label,
  onDelete,
  children,
}: Readonly<{
  title: ReactNode
  /** Accessible name when `title` isn't plain text. */
  label?: string
  /** Plan items can be removed; a water source isn't in the plan, so it has no delete. */
  onDelete?: () => void
  children: ReactNode
}>) {
  const { dispatch } = useTrackContext()
  const bodyRef = useRef<HTMLDivElement>(null)
  const moreBelow = useMoreBelow(bodyRef)
  // Focus goes back where it came from (the plan row or pin that opened the panel) when the
  // panel closes and would otherwise drop focus on the page.
  useEffect(() => {
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null
    return () => {
      const lost = !document.activeElement || document.activeElement === document.body
      // The map container is not a useful place to land (its name is all the map's text).
      if (lost && opener?.isConnected && !opener.classList.contains('leaflet-container')) opener.focus()
    }
  }, [])
  // On a phone the sheet leaves the map (whose stacking context keeps Leaflet's layers in) so
  // it can sit over the band below.
  const docked = useMediaQuery('(max-width: 639px)')
  const panel = (
    <aside
      data-inspector
      aria-label={typeof title === 'string' ? title : (label ?? t('Editar'))}
      className="fixed inset-x-0 bottom-0 z-[1200] flex max-h-[70dvh] flex-col border-t border-ink bg-white sm:absolute sm:inset-x-auto sm:top-3 sm:left-14 sm:bottom-auto sm:z-[1000] sm:max-h-[calc(100%-1.5rem)] sm:w-80 sm:border"
    >
      <div className="flex shrink-0 items-center justify-between border-b border-ink px-4 py-2.5">
        <h2 className="label-caps text-sm text-ink">{title}</h2>
        <CloseButton label={t('Cerrar')} onClick={() => dispatch({ type: 'SELECT', selection: null })} />
      </div>
      {/* A fade at the foot says the panel scrolls on, as the profile's toolbar does sideways. */}
      <div
        ref={bodyRef}
        className={`min-h-0 space-y-4 overflow-y-auto px-4 py-3 ${
          moreBelow ? '[mask-image:linear-gradient(to_top,transparent,#000_2.25rem)]' : ''
        }`}
      >
        {children}
      </div>
      {onDelete && (
        <div className="flex shrink-0 justify-end border-t border-gray-200 px-4 py-2 max-sm:pb-[max(0.5rem,env(safe-area-inset-bottom))]">
          <button
            type="button"
            className="label-caps px-2 py-1 text-[11px] text-tape hover:underline focus-visible:outline-2 focus-visible:outline-ink pointer-coarse:px-3 pointer-coarse:py-2"
            onClick={onDelete}
          >
            {t('Eliminar')}
          </button>
        </div>
      )}
    </aside>
  )
  return docked ? createPortal(panel, document.body) : panel
}

function Field({ label, children }: Readonly<{ label: string; children: ReactNode }>) {
  return (
    <label className="block">
      <span className="label-caps mb-1 block text-[11px] text-gray-600">{label}</span>
      {children}
    </label>
  )
}

function ZoneInspector({
  zone,
  isNew = false,
  lowerBound,
  upperBound,
}: Readonly<{
  zone: PaceZone
  /** Just drawn: a zone starts at the target pace and changes nothing until it gets its own, so
   * the panel opens ready to type it. */
  isNew?: boolean
  lowerBound: number
  upperBound: number
}>) {
  const { state, dispatch } = useTrackContext()
  const comparison = comparePace(zone.paceSecPerKm, state.settings.globalPaceSecPerKm)
  const color = PACE_COMPARISON_COLORS[comparison]
  const seconds = ((zone.endDistanceMeters - zone.startDistanceMeters) / 1000) * zone.paceSecPerKm
  const { etaAt, paceAt, effort } = usePlan()
  const range = effort ? paceRange(zone, paceAt) : null
  const arrival = etaAt(zone.startDistanceMeters)
  const exit = etaAt(zone.endDistanceMeters)
  const update = (patch: Partial<PaceZone>) => dispatch({ type: 'UPDATE_ZONE', id: zone.id, patch })
  const raceStart = raceStartOf(state.settings)
  const paceId = useId()
  // Not on touch, where it would throw the keyboard over the sheet that just opened. (Panel has
  // already noted where the focus came from: a child's effects run first.)
  const focusPace = useRef(isNew)
  useEffect(() => {
    if (!focusPace.current) return
    focusPace.current = false
    if (!window.matchMedia('(pointer: coarse)').matches) document.getElementById(paceId)?.focus()
  }, [paceId])

  return (
    <Panel
      // Named like its row in the plan sheet, so the two read as the same thing.
      title={
        <span className="flex items-center gap-2">
          <span className="h-3 w-3 shrink-0 rounded-sm" style={{ background: color.border }} />
          <span>
            {t('Zona')} <span className="font-mono tabular-nums">{formatPaceUnit(zone.paceSecPerKm)}</span>
            <span className="font-normal text-gray-500">
              {' '}
              · km {formatKmShort(zone.startDistanceMeters)}–{formatKmShort(zone.endDistanceMeters)}
            </span>
          </span>
        </span>
      }
      label={t('Zona {pace}, km {from} a {to}', {
        pace: formatPaceUnit(zone.paceSecPerKm),
        from: formatKmShort(zone.startDistanceMeters),
        to: formatKmShort(zone.endDistanceMeters),
      })}
      onDelete={() => dispatch({ type: 'REMOVE_ZONE', id: zone.id })}
    >
      <div className="grid grid-cols-2 gap-2">
        <Field label={t('Desde (km)')}>
          <CommitInput
            inputMode="decimal"
            variant="field"
            value={zone.startDistanceMeters / 1000}
            format={formatKm}
            parse={parseKm}
            invalidMessage={t('Escribe los km, como 12,5')}
            onCommit={(km) =>
              update({
                startDistanceMeters: Math.min(
                  Math.max(km * 1000, lowerBound),
                  zone.endDistanceMeters - MIN_ZONE_LENGTH_METERS,
                ),
              })
            }
          />
        </Field>
        <Field label={t('Hasta (km)')}>
          <CommitInput
            inputMode="decimal"
            variant="field"
            value={zone.endDistanceMeters / 1000}
            format={formatKm}
            parse={parseKm}
            invalidMessage={t('Escribe los km, como 12,5')}
            onCommit={(km) =>
              update({
                endDistanceMeters: Math.max(
                  Math.min(km * 1000, upperBound),
                  zone.startDistanceMeters + MIN_ZONE_LENGTH_METERS,
                ),
              })
            }
          />
        </Field>
      </div>
      <Field label={t('Ritmo medio de la zona (min/km)')}>
        <CommitInput
          id={paceId}
          variant="field"
          placeholder="m:ss"
          value={zone.paceSecPerKm}
          format={formatPace}
          parse={parsePaceInput}
          invalidMessage={paceInputMessage}
          onCommit={(sec) => update({ paceSecPerKm: sec })}
        />
      </Field>
      <p className="text-xs" style={{ color: color.text }}>
        {COMPARISON_TEXT[comparison]}
      </p>
      <dl className="grid grid-cols-2 gap-3">
        <div>
          <dt className="label-caps text-[11px] text-gray-600">{t('Duración')}</dt>
          <dd className="font-mono text-base font-semibold text-ink">{formatClock(seconds)}</dd>
        </div>
        <div>
          <dt className="label-caps text-[11px] text-gray-600">{t('Entras → sales')}</dt>
          <dd className="font-mono text-base font-semibold text-ink">
            {arrival !== null && exit !== null
              ? `${passageText(arrival, raceStart)} → ${passageText(exit, raceStart)}`
              : '—'}
          </dd>
        </div>
      </dl>
      {range && (
        <p className="text-xs leading-relaxed text-gray-600">
          {rich(
            'Con el ajuste por desnivel irás entre <b>{min}</b> y <b>{max}</b> /km según la pendiente. La zona dura lo mismo que a {pace} constante.',
            { b: (chunk) => <span className="font-mono text-gray-900 tabular-nums">{chunk}</span> },
            { min: formatPace(range.min), max: formatPace(range.max), pace: formatPace(zone.paceSecPerKm) },
          )}
        </p>
      )}
      <Field label={t('Nota')}>
        <input
          type="text"
          className={fieldClass('text')}
          key={zone.label ?? ''}
          maxLength={80}
          defaultValue={zone.label ?? ''}
          placeholder={t('Subida, viento, aprieta…')}
          onBlur={(e) => update({ label: e.target.value.trim() || undefined })}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              if (e.nativeEvent.isComposing || e.keyCode === 229) return
              e.preventDefault()
              e.currentTarget.blur()
            } else if (e.key === 'Escape') {
              e.preventDefault()
              e.currentTarget.value = zone.label ?? ''
              e.currentTarget.blur()
            }
          }}
        />
      </Field>
    </Panel>
  )
}

/** Fastest and slowest pace inside a zone once terrain spreads its time, sampled every 50 m. */
function paceRange(
  zone: PaceZone,
  paceAt: (d: number) => number | null,
): { min: number; max: number } | null {
  let min = Infinity
  let max = -Infinity
  for (let d = zone.startDistanceMeters; d < zone.endDistanceMeters; d += 50) {
    const pace = paceAt(d)
    if (pace === null) continue
    min = Math.min(min, pace)
    max = Math.max(max, pace)
  }
  // Within ~5 s/km the range adds nothing over the average.
  return Number.isFinite(min) && max - min >= 5 ? { min, max } : null
}

function MarkerInspector({ marker }: Readonly<{ marker: FeedMarker }>) {
  const { state, dispatch } = useTrackContext()
  const total = state.track?.totalDistanceMeters ?? 0
  const { etaAt } = usePlan()
  const eta = etaAt(marker.distanceMeters)
  const raceStart = raceStartOf(state.settings)
  const update = (patch: Partial<FeedMarker>) => dispatch({ type: 'UPDATE_MARKER', id: marker.id, patch })
  const style = FEED_MARKER_STYLE[marker.type]

  return (
    <Panel
      title={
        <span className="flex items-center gap-2" style={{ color: style.ink }}>
          <FeedIcon type={marker.type} />
          <span className="text-gray-900">
            {style.label}
            <span className="font-normal text-gray-500"> · km {formatKmShort(marker.distanceMeters)}</span>
          </span>
        </span>
      }
      label={`${style.label}, km ${formatKmShort(marker.distanceMeters)}`}
      onDelete={() => dispatch({ type: 'REMOVE_MARKER', id: marker.id })}
    >
      {/* Comida | Agua is a choice between two values: the segmented switch, like Perfil | Plan. */}
      <div className="flex border-b border-gray-200" role="group" aria-label={t('Tipo de avituallamiento')}>
        {(['food', 'drink'] as const).map((type) => (
          <button
            key={type}
            type="button"
            aria-pressed={marker.type === type}
            onClick={() => update({ type })}
            className={`${segmentClass(marker.type === type)} flex items-center gap-1.5`}
          >
            <span style={{ color: FEED_MARKER_STYLE[type].ink }}>
              <FeedIcon type={type} />
            </span>
            {FEED_MARKER_STYLE[type].label}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-2">
        <Field label={t('Km')}>
          <CommitInput
            inputMode="decimal"
            variant="field"
            value={marker.distanceMeters / 1000}
            format={formatKm}
            parse={parseKm}
            invalidMessage={t('Escribe los km, como 12,5')}
            onCommit={(km) => update({ distanceMeters: Math.min(Math.max(km * 1000, 0), total) })}
          />
        </Field>
        <div>
          <span className="label-caps mb-1 block text-[11px] text-gray-600">
            {raceStart ? t('Hora de paso') : t('Paso estimado')}
          </span>
          <p className="pt-0.5 pb-1 font-mono text-base font-semibold text-ink">
            {passageText(eta, raceStart)}
          </p>
        </div>
      </div>
      <Field label={t('Nota')}>
        <input
          type="text"
          className={fieldClass('text')}
          key={marker.label ?? ''}
          maxLength={80}
          defaultValue={marker.label ?? ''}
          placeholder={t('Gel, isotónica…')}
          onBlur={(e) => update({ label: e.target.value.trim() || undefined })}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              if (e.nativeEvent.isComposing || e.keyCode === 229) return
              e.preventDefault()
              e.currentTarget.blur()
            } else if (e.key === 'Escape') {
              e.preventDefault()
              e.currentTarget.value = marker.label ?? ''
              e.currentTarget.blur()
            }
          }}
        />
      </Field>
    </Panel>
  )
}

/** A water source from OpenStreetMap, in the inspector's anatomy (a floating card on desktop,
 * a sheet on a phone): what it is, when you'd pass it, and one action to plan a drink there.
 * Adding it closes the card and selects the new drink. */
function WaterSourceInspector({ id }: Readonly<{ id: string }>) {
  const { state, dispatch } = useTrackContext()
  const { pois } = usePois()
  const { etaAt } = usePlan()
  const poi = pois.find((p) => p.id === id)
  if (!poi) return null
  const eta = etaAt(poi.distance)
  const raceStart = raceStartOf(state.settings)
  return (
    <Panel
      title={
        <span className="flex items-center gap-2" style={{ color: FEED_MARKER_STYLE.drink.ink }}>
          <WaterSourceIcon className="h-3.5 w-3.5" />
          <span className="text-ink">{poiLabel(poi)}</span>
        </span>
      }
      label={t('{name}, fuente cercana', { name: poiLabel(poi) })}
    >
      <dl className="grid grid-cols-2 gap-3">
        <div>
          <dt className="label-caps text-[11px] text-gray-600">{t('Km')}</dt>
          <dd className="font-mono text-base font-semibold text-ink">{formatRowKm(poi.distance)}</dd>
        </div>
        <div>
          <dt className="label-caps text-[11px] text-gray-600">
            {raceStart ? t('Hora de paso') : t('Paso estimado')}
          </dt>
          <dd className="font-mono text-base font-semibold text-ink">{passageText(eta, raceStart)}</dd>
        </div>
      </dl>
      <p className="text-xs text-gray-600">
        {waterSourceParts(poi).where
          ? t('{where} de la ruta.', { where: capitalize(waterSourceParts(poi).where.slice(1, -1)) })
          : t('En la ruta.')}{' '}
        {t('Según OpenStreetMap: comprueba que corre antes de contar con ella.')}
      </p>
      <button
        type="button"
        onClick={() =>
          dispatch({
            type: 'ADD_MARKER',
            marker: {
              id: crypto.randomUUID(),
              type: 'drink',
              distanceMeters: poi.distance,
              label: poi.name ?? t('Fuente'),
            },
          })
        }
        className="label-caps w-full border border-ink bg-white px-2.5 py-2 text-[11px] text-ink hover:bg-ink hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink pointer-coarse:min-h-11"
      >
        {t('Añadir como avituallamiento de agua')}
      </button>
    </Panel>
  )
}

function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1)
}
