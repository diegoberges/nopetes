import L from 'leaflet'
import { useMemo, useState } from 'react'
import { Marker, Polyline, useMapEvents } from 'react-leaflet'
import { interpolateAtDistance } from '../lib/geo'
import type { TrackPoint } from '../types/track'
import { t } from '../i18n'
import { formatClock } from '../lib/plan'
import { useWindAlongRoute, type WindPoint } from '../lib/useWindAlongRoute'
import { useTrackContext } from '../state/TrackContext'
import { windHex, windText, windWord } from './weatherLabels'

/** Minimum on-screen distance between two arrows, so they never pile up when zoomed out. */
const MIN_SPACING_PX = 72

/** How far beside the route the wind disc sits, so the route keeps its grade colours. */
const SIDE_OFFSET_PX = 16

/** A wind mark standing just beside the route, on its right-hand side (screen offset from the
 * course bearing), so the line's grade colours stay unbroken. Every mark is a disc filled with
 * its wind colour (orange de cara, green a favor, slate lateral) and a white arrow, so how the
 * wind hits reads at a glance from the colour and where it blows from the arrow. With the
 * weather layer on, chosen marks carry a "3° · 81 %" tag. */
function arrowIcon(p: WindPoint, withTag: boolean): L.DivIcon {
  const color = windHex(p.relative, p.windSpeed)
  // Bigger arrow for stronger wind (10-15 px between calm and ~40 km/h) on an 18 px disc.
  const arrow = Math.round(10 + Math.min(p.windSpeed, 40) * 0.12)
  const disc = 18
  const rotation = (p.windFrom + 180) % 360 // point where the wind blows TO
  // Right-hand normal of the course in screen space (north up): (cos θ, sin θ).
  const θ = ((p.courseBearing ?? 0) * Math.PI) / 180
  const ox = p.courseBearing === null ? 0 : Math.cos(θ) * SIDE_OFFSET_PX
  const oy = p.courseBearing === null ? 0 : Math.sin(θ) * SIDE_OFFSET_PX
  const tag = withTag
    ? `<span class="absolute top-1/2 left-[21px] -translate-y-1/2 border border-ink bg-white px-1 py-px font-mono text-[11px] leading-none font-semibold whitespace-nowrap text-ink">${Math.round(p.temperature)}° · ${Math.round(p.humidity)} %</span>`
    : ''
  return L.divIcon({
    className: '',
    iconSize: [disc, disc],
    iconAnchor: [disc / 2 - ox, disc / 2 - oy],
    html: `<div style="width:${disc}px;height:${disc}px;background:${color}" class="relative flex items-center justify-center rounded-full shadow-[0_1px_2px_rgba(0,0,0,.35)] ring-[1.5px] ring-white">
      <svg viewBox="0 0 24 24" width="${arrow}" height="${arrow}" style="transform:rotate(${rotation}deg)">
        <path d="M12 2 L19 16 L12 12.5 L5 16 Z" fill="#fff" stroke-linejoin="round"/>
        <path d="M12 12.5 V22" stroke="#fff" stroke-width="3" stroke-linecap="round"/>
      </svg>${tag}
    </div>`,
  })
}

/** Where the temperature and humidity tag is worth its room: by each planned feed (where you
 * stop and decide what to take) and every 5 km, not at every arrow. */
const TAG_EVERY_METERS = 5000
const TAG_NEAR_FEED_METERS = 600

function tagged(p: WindPoint, feeds: number[]): boolean {
  if (feeds.some((d) => Math.abs(d - p.distance) <= TAG_NEAR_FEED_METERS)) return true
  const nearestFive = Math.round(p.distance / TAG_EVERY_METERS) * TAG_EVERY_METERS
  return nearestFive > 0 && Math.abs(p.distance - nearestFive) < 500
}

function arrowTitle(p: WindPoint): string {
  const word = windWord(p.relative, p.windSpeed)
  const relative = word ? ` (${word})` : ''
  return `km ${(p.distance / 1000).toFixed(0)} · ${t('paso {time}', { time: formatClock(p.eta) })} · ${windText(p.windSpeed, p.windFrom)}${relative}`
}

/** One arrow per km along the route showing the wind the runner will meet there, at their
 * expected passage time: pointing where it blows, colored by how it hits (head/tail/cross)
 * and sized by its strength. Hovering (or tapping) a disc paints, under the route and in its
 * colour, the stretch its figures stand for. */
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
      if (kept.every((k) => k.px.distanceTo(px) >= MIN_SPACING_PX)) {
        kept.push({ p, px })
      }
    }
    return kept.map((k) => k.p)
  }, [points, zoom, map])
  const feeds = state.markers.map((m) => m.distanceMeters)
  // The disc under the pointer (by its distance) and the stretch its sample stands for: half way
  // to the samples before and after it, the same split the profile's wind lane uses.
  const [hovered, setHovered] = useState<number | null>(null)
  const span = useMemo(() => {
    const track = state.track
    if (hovered === null || !track) return null
    const i = points.findIndex((q) => q.distance === hovered)
    if (i < 0) return null
    const p = points[i]
    const from = i === 0 ? 0 : (points[i - 1].distance + p.distance) / 2
    const to = i === points.length - 1 ? track.totalDistanceMeters : (p.distance + points[i + 1].distance) / 2
    return { positions: routeBetween(track.points, from, to), color: windHex(p.relative, p.windSpeed) }
  }, [hovered, points, state.track])

  if (!wind) return null

  return (
    <>
      {/* The stretch the hovered disc's figures stand for, painted in its wind colour under
          the route (sent to the back of the overlay layer as soon as it is added). */}
      {span && (
        <Polyline
          key={`${span.color}-${span.positions.length}-${span.positions[0]?.join()}`}
          positions={span.positions}
          pathOptions={{ color: span.color, weight: 22, opacity: 0.7, lineCap: 'round', lineJoin: 'round' }}
          interactive={false}
          eventHandlers={{ add: (e) => (e.target as L.Polyline).bringToBack() }}
        />
      )}
      {visible.map((p) => (
        <Marker
          key={p.distance}
          position={[p.lat, p.lon]}
          icon={arrowIcon(p, weather && tagged(p, feeds))}
          keyboard={false}
          title={arrowTitle(p)}
          eventHandlers={{
            mouseover: () => setHovered(p.distance),
            mouseout: () => setHovered(null),
            // On touch there is no hover: a tap shows the stretch, another tap hides it.
            click: () => setHovered((d) => (d === p.distance ? null : p.distance)),
          }}
        />
      ))}
    </>
  )
}

/** The route between two distances, as map positions (ends interpolated). */
function routeBetween(points: TrackPoint[], from: number, to: number): [number, number][] {
  const start = interpolateAtDistance(points, from)
  const end = interpolateAtDistance(points, to)
  const inner = points
    .filter((q) => q.distance > from && q.distance < to)
    .map((q): [number, number] => [q.lat, q.lon])
  return [
    ...(start ? [[start.lat, start.lon] as [number, number]] : []),
    ...inner,
    ...(end ? [[end.lat, end.lon] as [number, number]] : []),
  ]
}
