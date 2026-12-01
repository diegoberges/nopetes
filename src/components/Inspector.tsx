import { createPortal } from 'react-dom'
import { useMediaQuery } from '../lib/useMediaQuery'
import { TextInput } from 'flowbite-react'
import type { ReactNode } from 'react'
import {
  comparePace,
  formatKm,
  formatPace,
  PACE_COMPARISON_COLORS,
  parseKm,
  parsePaceInput,
} from '../lib/pace'
import { formatClock } from '../lib/plan'
import { formatRowKm, passageText } from '../lib/planSheet'
import { usePlan } from '../lib/usePlan'
import { MIN_ZONE_LENGTH_METERS } from '../lib/zones'
import { useTrackContext } from '../state/TrackContext'
import { raceStartOf } from '../state/trackReducer'
import type { FeedMarker, PaceZone } from '../types/track'
import { CommitInput } from './CommitInput'
import { FEED_MARKER_STYLE } from './feedMarkers'
import { CloseButton, FeedIcon } from './icons'
import { ToolButton } from './ui'

const COMPARISON_TEXT = {
  faster: 'Más rápido que el objetivo',
  slower: 'Más lento que el objetivo',
  even: 'Al ritmo objetivo',
  unknown: 'Sin ritmo objetivo',
} as const

/** Floating panel over the map to edit whatever is selected on the timeline or map. */
export function Inspector() {
  const { state } = useTrackContext()
  const sel = state.ui.selection
  if (!sel || !state.track) return null

  if (sel.kind === 'zone') {
    const zones = [...state.zones].sort((a, b) => a.startDistanceMeters - b.startDistanceMeters)
    const index = zones.findIndex((z) => z.id === sel.id)
    if (index === -1) return null
    return (
      <ZoneInspector
        key={sel.id}
        zone={zones[index]}
        lowerBound={zones[index - 1]?.endDistanceMeters ?? 0}
        upperBound={zones[index + 1]?.startDistanceMeters ?? state.track.totalDistanceMeters}
      />
    )
  }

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
}: {
  title: ReactNode
  /** Accessible name when `title` isn't plain text. */
  label?: string
  onDelete: () => void
  children: ReactNode
}) {
  const { dispatch } = useTrackContext()
  // On a phone the sheet leaves the map (whose stacking context keeps Leaflet's layers in) so
  // it can sit over the band below.
  const docked = useMediaQuery('(max-width: 639px)')
  const panel = (
    <aside
      data-inspector
      aria-label={typeof title === 'string' ? title : (label ?? 'Editar')}
      className="fixed inset-x-0 bottom-0 z-[1200] flex max-h-[70dvh] flex-col rounded-t-xl border-t border-gray-200 bg-white shadow-[0_-8px_24px_rgba(15,23,42,0.12)] sm:absolute sm:inset-x-auto sm:top-14 sm:right-3 sm:bottom-auto sm:z-[1000] sm:max-h-[calc(100%-4.5rem)] sm:w-72 sm:rounded-lg sm:border sm:bg-white/95 sm:shadow-lg sm:backdrop-blur"
    >
      <div className="flex shrink-0 items-center justify-between border-b border-gray-100 px-3 py-2">
        <h2 className="text-sm font-semibold text-gray-900">{title}</h2>
        <CloseButton label="Cerrar" onClick={() => dispatch({ type: 'SELECT', selection: null })} />
      </div>
      <div className="min-h-0 space-y-3 overflow-y-auto p-3">{children}</div>
      <div className="flex shrink-0 justify-end border-t border-gray-100 px-3 py-2 max-sm:pb-[max(0.5rem,env(safe-area-inset-bottom))]">
        <button
          type="button"
          className="rounded-md px-2 py-1 text-xs font-medium text-red-700 hover:bg-red-50 focus-visible:outline-2 focus-visible:outline-blue-600 pointer-coarse:px-3 pointer-coarse:py-2"
          onClick={onDelete}
        >
          Eliminar
        </button>
      </div>
    </aside>
  )
  return docked ? createPortal(panel, document.body) : panel
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-[11px] text-gray-500">{label}</span>
      {children}
    </label>
  )
}

const inputClass = '[&_input]:py-1 [&_input]:font-mono [&_input]:tabular-nums'

function ZoneInspector({
  zone,
  lowerBound,
  upperBound,
}: {
  zone: PaceZone
  lowerBound: number
  upperBound: number
}) {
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

  return (
    <Panel
      // Named like its row in the plan sheet, so the two read as the same thing.
      title={
        <span className="flex items-center gap-2">
          <span className="h-3 w-3 shrink-0 rounded-sm" style={{ background: color.border }} />
          <span>
            Zona <span className="font-mono tabular-nums">{formatPace(zone.paceSecPerKm)}</span>
            <span className="font-normal text-gray-500">
              {' '}
              · km {formatRowKm(zone.startDistanceMeters)}–{formatRowKm(zone.endDistanceMeters)}
            </span>
          </span>
        </span>
      }
      label={`Zona ${formatPace(zone.paceSecPerKm)}, km ${formatRowKm(zone.startDistanceMeters)} a ${formatRowKm(zone.endDistanceMeters)}`}
      onDelete={() => dispatch({ type: 'REMOVE_ZONE', id: zone.id })}
    >
      <div className="grid grid-cols-2 gap-2">
        <Field label="Desde (km)">
          <CommitInput
            sizing="sm"
            inputMode="decimal"
            className={inputClass}
            value={zone.startDistanceMeters / 1000}
            format={formatKm}
            parse={parseKm}
            invalidMessage="Escribe los km, como 12,5"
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
        <Field label="Hasta (km)">
          <CommitInput
            sizing="sm"
            inputMode="decimal"
            className={inputClass}
            value={zone.endDistanceMeters / 1000}
            format={formatKm}
            parse={parseKm}
            invalidMessage="Escribe los km, como 12,5"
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
      <Field label="Ritmo medio de la zona (min/km)">
        <CommitInput
          sizing="sm"
          className={inputClass}
          placeholder="5:30"
          value={zone.paceSecPerKm}
          format={formatPace}
          parse={parsePaceInput}
          invalidMessage="Usa min:seg por km, como 5:30"
          onCommit={(sec) => update({ paceSecPerKm: sec })}
        />
      </Field>
      <p className="text-xs" style={{ color: color.text }}>
        {COMPARISON_TEXT[comparison]}
      </p>
      <dl className="grid grid-cols-2 gap-2 text-xs">
        <div>
          <dt className="text-gray-500">Duración</dt>
          <dd className="font-mono tabular-nums text-gray-900">{formatClock(seconds)}</dd>
        </div>
        <div>
          <dt className="text-gray-500">Entras → sales</dt>
          <dd className="font-mono tabular-nums text-gray-900">
            {arrival !== null && exit !== null
              ? `${passageText(arrival, raceStart)} → ${passageText(exit, raceStart)}`
              : '—'}
          </dd>
        </div>
      </dl>
      {range && (
        <p className="text-xs leading-relaxed text-gray-600">
          Con el ajuste por desnivel irás entre{' '}
          <span className="font-mono text-gray-900 tabular-nums">{formatPace(range.min)}</span> y{' '}
          <span className="font-mono text-gray-900 tabular-nums">{formatPace(range.max)}</span> /km según la
          pendiente. La zona dura lo mismo que a {formatPace(zone.paceSecPerKm)} constante.
        </p>
      )}
      <Field label="Nota">
        <TextInput
          key={zone.label ?? ''}
          sizing="sm"
          maxLength={80}
          defaultValue={zone.label ?? ''}
          placeholder="Subida, viento, aprieta…"
          onBlur={(e) => update({ label: e.target.value.trim() || undefined })}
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

function MarkerInspector({ marker }: { marker: FeedMarker }) {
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
            <span className="font-normal text-gray-500"> · km {formatRowKm(marker.distanceMeters)}</span>
          </span>
        </span>
      }
      label={`${style.label}, km ${formatRowKm(marker.distanceMeters)}`}
      onDelete={() => dispatch({ type: 'REMOVE_MARKER', id: marker.id })}
    >
      <div className="flex gap-2">
        {(['food', 'drink'] as const).map((type) => (
          <ToolButton key={type} toggle active={marker.type === type} onClick={() => update({ type })}>
            <span style={{ color: marker.type === type ? undefined : FEED_MARKER_STYLE[type].ink }}>
              <FeedIcon type={type} />
            </span>
            {FEED_MARKER_STYLE[type].label}
          </ToolButton>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-2">
        <Field label="Km">
          <CommitInput
            sizing="sm"
            inputMode="decimal"
            className={inputClass}
            value={marker.distanceMeters / 1000}
            format={formatKm}
            parse={parseKm}
            invalidMessage="Escribe los km, como 12,5"
            onCommit={(km) => update({ distanceMeters: Math.min(Math.max(km * 1000, 0), total) })}
          />
        </Field>
        <div>
          <span className="mb-1 block text-[11px] text-gray-500">
            {raceStart ? 'Hora de paso' : 'Paso estimado'}
          </span>
          <p className="py-1 font-mono text-sm tabular-nums text-gray-900">{passageText(eta, raceStart)}</p>
        </div>
      </div>
      <Field label="Nota">
        <TextInput
          key={marker.label ?? ''}
          sizing="sm"
          maxLength={80}
          defaultValue={marker.label ?? ''}
          placeholder="Gel, isotónica…"
          onBlur={(e) => update({ label: e.target.value.trim() || undefined })}
        />
      </Field>
    </Panel>
  )
}
