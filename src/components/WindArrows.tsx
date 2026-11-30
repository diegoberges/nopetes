import L from 'leaflet'
import { useMemo, useState } from 'react'
import { Marker, useMapEvents } from 'react-leaflet'
import { formatClock } from '../lib/plan'
import { useWindAlongRoute, type WindPoint } from '../lib/useWindAlongRoute'
import { RELATIVE_WIND_HEX, RELATIVE_WIND_LABEL, windText } from './weatherLabels'

/** Minimum on-screen distance between two arrows, so they never pile up when zoomed out. */
const MIN_SPACING_PX = 34

function arrowIcon(p: WindPoint): L.DivIcon {
  const color = RELATIVE_WIND_HEX[p.relative ?? 'unknown']
  // Bigger arrow for stronger wind (16-28 px between calm and ~40 km/h).
  const size = Math.round(16 + Math.min(p.windSpeed, 40) * 0.3)
  const rotation = (p.windFrom + 180) % 360 // point where the wind blows TO
  return L.divIcon({
    className: '',
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    html: `<svg viewBox="0 0 24 24" width="${size}" height="${size}" style="transform:rotate(${rotation}deg);filter:drop-shadow(0 1px 1px rgb(0 0 0 / .35))">
      <path d="M12 2 L19 16 L12 12.5 L5 16 Z" fill="${color}" stroke="#fff" stroke-width="1.5" stroke-linejoin="round"/>
      <path d="M12 12.5 V22" stroke="${color}" stroke-width="2.5" stroke-linecap="round"/>
    </svg>`,
  })
}

function arrowTitle(p: WindPoint): string {
  const relative = p.relative ? ` (${RELATIVE_WIND_LABEL[p.relative]})` : ''
  return `km ${(p.distance / 1000).toFixed(0)} · paso ${formatClock(p.eta)} · ${windText(p.windSpeed, p.windFrom)}${relative}`
}

/** One arrow per km along the route showing the wind the runner will meet there, at their
 * expected passage time: pointing where it blows, colored by how it hits (head/tail/cross)
 * and sized by its strength. */
export function WindArrows() {
  const points = useWindAlongRoute()
  const [zoom, setZoom] = useState<number | null>(null)
  const map = useMapEvents({ zoomend: () => setZoom(map.getZoom()) })

  const visible = useMemo(() => {
    const currentZoom = zoom ?? map.getZoom()
    const kept: { p: WindPoint; px: L.Point }[] = []
    for (const p of points) {
      const px = map.project([p.lat, p.lon], currentZoom)
      if (kept.every((k) => k.px.distanceTo(px) >= MIN_SPACING_PX)) kept.push({ p, px })
    }
    return kept.map((k) => k.p)
  }, [points, zoom, map])

  return (
    <>
      {visible.map((p) => (
        <Marker
          key={p.distance}
          position={[p.lat, p.lon]}
          icon={arrowIcon(p)}
          interactive={false}
          keyboard={false}
          title={arrowTitle(p)}
        />
      ))}
    </>
  )
}
