import { useWindAlongRoute } from '../lib/useWindAlongRoute'
import { useTrackContext } from '../state/TrackContext'
import { CALM_HEX, RELATIVE_WIND_HEX } from './weatherLabels'
import { t } from '../i18n'

const ITEMS = [
  { key: 'head', label: t('de cara') },
  { key: 'tail', label: t('a favor') },
  { key: 'cross-left', label: t('lateral') },
  { key: 'calm', label: t('calma') },
] as const

/** A small copy of the map's wind disc: filled with the wind's colour, white arrow. */
export function WindSwatch({ kind }: Readonly<{ kind: 'head' | 'tail' | 'cross-left' | 'calm' }>) {
  const color = kind === 'calm' ? CALM_HEX : RELATIVE_WIND_HEX[kind]
  return (
    <span className="flex h-3.5 w-3.5 items-center justify-center rounded-full" style={{ background: color }}>
      <svg viewBox="0 0 24 24" className="h-2.5 w-2.5" aria-hidden="true">
        <path d="M12 2 L19 16 L12 12.5 L5 16 Z" fill="#fff" />
        <path d="M12 12.5 V22" stroke="#fff" strokeWidth={3} strokeLinecap="round" />
      </svg>
    </span>
  )
}

/** Legend for the wind arrows, bottom-left of the map just above the tile credits. Only shown
 * when the arrows are; on a phone the map is too small for it, and the same key sits in the
 * layers card next to "Viento". */
export function WindLegend() {
  const points = useWindAlongRoute()
  const { state } = useTrackContext()
  // It steps aside while a point's card or the inspector is on the map: they carry the very
  // conditions it explains, and Leaflet's cards can't be layered above it.
  const hidden = state.hoverDistanceMeters !== null || state.ui.selection !== null
  if (points.length === 0 || !state.settings.mapLayers.wind) return null

  return (
    <div
      className={`absolute bottom-8 left-3 z-[1000] max-sm:hidden transition-opacity ${hidden ? 'pointer-events-none opacity-0' : ''} border border-ink bg-white px-2.5 py-1.5 text-[11px] text-gray-600`}
    >
      <p className="label-caps mb-0.5 text-[11px] text-ink">{t('Viento a tu paso')}</p>
      <ul className="flex gap-3">
        {ITEMS.map(({ key, label }) => (
          <li key={key} className="flex items-center gap-1">
            <WindSwatch kind={key} />
            {label}
          </li>
        ))}
      </ul>
    </div>
  )
}
