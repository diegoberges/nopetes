import L from 'leaflet'
import { useMemo, useState } from 'react'
import { Marker, useMapEvents } from 'react-leaflet'
import { formatClock } from '../lib/plan'
import { useWindAlongRoute, type WindPoint } from '../lib/useWindAlongRoute'
import { useTrackContext } from '../state/TrackContext'
import { RELATIVE_WIND_HEX, RELATIVE_WIND_LABEL, windText } from './weatherLabels'

/** Minimum on-screen distance between two arrows, so they never pile up when zoomed out. */
const MIN_SPACING_PX = 72

/** The arrow sits on a small white disc so it reads as a mark on top of the route, not as part
 * of the route's grade colours. With the "Temperatura y humedad" layer on, a small tag beside it
 * reads the conditions at your passage ("3° · 81 %"), so the map gives the whole picture. */
function arrowIcon(p: WindPoint, withWeather: boolean): L.DivIcon {
  const color = RELATIVE_WIND_HEX[p.relative ?? 'unknown']
  // Bigger arrow for stronger wind (10-15 px between calm and ~40 km/h) on an 18 px disc.
  const arrow = Math.round(10 + Math.min(p.windSpeed, 40) * 0.12)
  const disc = 18
  const rotation = (p.windFrom + 180) % 360 // point where the wind blows TO
  const tag = withWeather
    ? `<span class="absolute top-1/2 left-[21px] -translate-y-1/2 border border-ink bg-white px-1 py-px font-mono text-[11px] leading-none font-semibold whitespace-nowrap text-ink">${Math.round(p.temperature)}° · ${Math.round(p.humidity)} %</span>`
    : ''
  return L.divIcon({
    className: '',
    iconSize: [disc, disc],
    iconAnchor: [disc / 2, disc / 2],
    html: `<div style="width:${disc}px;height:${disc}px" class="relative flex items-center justify-center rounded-full bg-white shadow-[0_1px_2px_rgba(0,0,0,.35)]">
      <svg viewBox="0 0 24 24" width="${arrow}" height="${arrow}" style="transform:rotate(${rotation}deg)">
        <path d="M12 2 L19 16 L12 12.5 L5 16 Z" fill="${color}" stroke-linejoin="round"/>
        <path d="M12 12.5 V22" stroke="${color}" stroke-width="3" stroke-linecap="round"/>
      </svg>${tag}
    </div>`,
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
  const { state } = useTrackContext()
  const { wind, weather } = state.settings.mapLayers
  const [zoom, setZoom] = useState<number | null>(null)
  const map = useMapEvents({ zoomend: () => setZoom(map.getZoom()) })

  const visible = useMemo(() => {
    const currentZoom = zoom ?? map.getZoom()
    const kept: { p: WindPoint; px: L.Point }[] = []
    for (const p of points) {
      const px = map.project([p.lat, p.lon], currentZoom)
      // With the weather tags on, arrows need more room so the tags never overlap.
      if (kept.every((k) => k.px.distanceTo(px) >= (weather ? MIN_SPACING_PX * 1.4 : MIN_SPACING_PX))) {
        kept.push({ p, px })
      }
    }
    return kept.map((k) => k.p)
  }, [points, zoom, map, weather])

  if (!wind) return null

  return (
    <>
      {visible.map((p) => (
        <Marker
          key={p.distance}
          position={[p.lat, p.lon]}
          icon={arrowIcon(p, weather)}
          interactive={false}
          keyboard={false}
          title={arrowTitle(p)}
        />
      ))}
    </>
  )
}
