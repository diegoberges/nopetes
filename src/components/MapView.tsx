import L from 'leaflet'
import { useEffect, useMemo, useRef } from 'react'
import {
  CircleMarker,
  MapContainer,
  Marker,
  Polyline,
  TileLayer,
  Tooltip,
  useMap,
  useMapEvents,
} from 'react-leaflet'
import { findNearestIndexByLatLng, interpolateAtDistance } from '../lib/geo'
import { MAP_STYLES } from '../lib/mapStyles'
import { comparePace, PACE_COMPARISON_COLORS } from '../lib/pace'
import { useTrackContext } from '../state/TrackContext'
import type { FeedMarker } from '../types/track'
import { FEED_MARKER_STYLE } from './feedMarkers'
import { ImportPanel } from './ImportPanel'
import { PointCard } from './PointCard'
import { WindArrows } from './WindArrows'
import { WindLegend } from './WindLegend'
import { usePointInfo } from '../lib/usePointInfo'
import { Inspector } from './Inspector'
import { MapStyleSwitch } from './MapStyleSwitch'

function feedIcon(type: FeedMarker['type'], selected: boolean): L.DivIcon {
  const { glyph, color } = FEED_MARKER_STYLE[type]
  const size = selected ? 30 : 24
  const ring = selected
    ? 'box-shadow:0 0 0 3px #fff,0 0 0 5px #2563eb;'
    : 'box-shadow:0 1px 3px rgba(0,0,0,.35);'
  return L.divIcon({
    html: `<div style="width:${size}px;height:${size}px;background:${color};${ring}" class="flex items-center justify-center rounded-full border-2 border-white text-xs">${glyph}</div>`,
    className: '',
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  })
}

/** Fits the map view to the track's bounds whenever a new track is loaded. */
function FitBoundsOnLoad({ trackId }: { trackId: string | null }) {
  const map = useMap()
  const { state } = useTrackContext()

  useEffect(() => {
    if (!state.track || state.track.points.length === 0) return
    const bounds = L.latLngBounds(state.track.points.map((p) => [p.lat, p.lon] as [number, number]))
    map.fitBounds(bounds, { padding: [24, 24] })
    // Only re-fit when the track identity changes, not on every point/state update.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trackId])

  return null
}

/** Map -> timeline hover sync: mousemove over the route finds the nearest track point and
 * dispatches SET_HOVER_DISTANCE, throttled to one dispatch per animation frame since Leaflet
 * fires mousemove far more often than that. Shared by the base route and the zone overlays. */
function useRouteHoverHandlers(): L.LeafletEventHandlerFnMap {
  const { state, dispatch } = useTrackContext()
  const rafPendingRef = useRef(false)
  const latestLatLngRef = useRef<L.LatLng | null>(null)
  const track = state.track

  return useMemo(
    () => ({
      mousemove: (e: L.LeafletMouseEvent) => {
        latestLatLngRef.current = e.latlng
        if (rafPendingRef.current) return
        rafPendingRef.current = true
        requestAnimationFrame(() => {
          rafPendingRef.current = false
          const latlng = latestLatLngRef.current
          if (!latlng || !track) return
          const idx = findNearestIndexByLatLng(track.points, latlng.lat, latlng.lng)
          dispatch({ type: 'SET_HOVER_DISTANCE', distanceMeters: track.points[idx].distance })
        })
      },
      mouseout: () => dispatch({ type: 'SET_HOVER_DISTANCE', distanceMeters: null }),
    }),
    [dispatch, track],
  )
}

function RoutePolyline() {
  const { state } = useTrackContext()
  const hoverHandlers = useRouteHoverHandlers()

  const positions = useMemo<[number, number][]>(
    () => state.track?.points.map((p) => [p.lat, p.lon]) ?? [],
    [state.track],
  )

  if (positions.length === 0) return null

  return (
    <>
      {/* White casing so the route reads well on any tile style. */}
      <Polyline
        positions={positions}
        interactive={false}
        pathOptions={{ color: '#fff', weight: 7, opacity: 0.9 }}
      />
      <Polyline
        positions={positions}
        eventHandlers={hoverHandlers}
        pathOptions={{ color: '#475569', weight: 4 }}
      />
    </>
  )
}

/** Re-draws each pace zone's stretch of the route on top of the base line, colored by
 * whether it's faster/slower than the global pace — same colors as the profile bands. */
function ZoneSegments() {
  const { state, dispatch } = useTrackContext()
  const hoverHandlers = useRouteHoverHandlers()
  const selectedId = state.ui.selection?.kind === 'zone' ? state.ui.selection.id : null
  const track = state.track
  const segments = useMemo(() => {
    if (!track) return []
    return state.zones.map((zone) => {
      const positions: [number, number][] = []
      const start = interpolateAtDistance(track.points, zone.startDistanceMeters)
      if (start) positions.push([start.lat, start.lon])
      for (const p of track.points) {
        if (p.distance > zone.startDistanceMeters && p.distance < zone.endDistanceMeters)
          positions.push([p.lat, p.lon])
      }
      const end = interpolateAtDistance(track.points, zone.endDistanceMeters)
      if (end) positions.push([end.lat, end.lon])
      const color =
        PACE_COMPARISON_COLORS[comparePace(zone.paceSecPerKm, state.settings.globalPaceSecPerKm)].border
      return { id: zone.id, positions, color }
    })
  }, [track, state.zones, state.settings.globalPaceSecPerKm])

  return (
    <>
      {segments.map((s) => (
        <Polyline
          key={s.id}
          positions={s.positions}
          eventHandlers={{
            ...hoverHandlers,
            click: () => dispatch({ type: 'SELECT', selection: { kind: 'zone', id: s.id } }),
          }}
          pathOptions={{
            color: s.color,
            weight: s.id === selectedId ? 9 : 6,
            opacity: 1,
            bubblingMouseEvents: false,
          }}
        />
      ))}
    </>
  )
}

/** Highlights the point on the map matching the current hoverDistanceMeters, whichever side
 * (map or timeline) originated the hover, with a card showing timing and expected weather. */
function HoverPositionMarker() {
  const { state } = useTrackContext()
  const info = usePointInfo(state.hoverDistanceMeters)
  if (!state.track || state.hoverDistanceMeters === null || !info) return null

  const position = interpolateAtDistance(state.track.points, state.hoverDistanceMeters)
  if (!position) return null

  return (
    <CircleMarker
      center={[position.lat, position.lon]}
      radius={7}
      interactive={false}
      pathOptions={{ color: '#fff', fillColor: '#2563eb', fillOpacity: 1, weight: 3 }}
    >
      <Tooltip permanent direction="top" offset={[0, -10]} className="point-card-tooltip">
        <PointCard info={info} />
      </Tooltip>
    </CircleMarker>
  )
}

function FeedMarkerPins() {
  const { state, dispatch } = useTrackContext()
  const track = state.track
  if (!track) return null
  const selectedId = state.ui.selection?.kind === 'marker' ? state.ui.selection.id : null

  return (
    <>
      {state.markers.map((marker) => {
        const position = interpolateAtDistance(track.points, marker.distanceMeters)
        if (!position) return null
        const selected = marker.id === selectedId
        return (
          <Marker
            key={marker.id}
            position={[position.lat, position.lon]}
            icon={feedIcon(marker.type, selected)}
            zIndexOffset={selected ? 1000 : 0}
            alt={marker.label || FEED_MARKER_STYLE[marker.type].label}
            eventHandlers={{
              click: () => dispatch({ type: 'SELECT', selection: { kind: 'marker', id: marker.id } }),
            }}
          />
        )
      })}
    </>
  )
}

/** Clicking empty map closes the inspector. */
function DeselectOnMapClick() {
  const { dispatch } = useTrackContext()
  useMapEvents({ click: () => dispatch({ type: 'SELECT', selection: null }) })
  return null
}

export function MapView() {
  const { state } = useTrackContext()
  const style = MAP_STYLES[state.settings.mapStyle]

  return (
    <div className="relative isolate z-0 min-h-0 flex-1">
      <MapContainer center={[40.4168, -3.7038]} zoom={6} className="h-full w-full" scrollWheelZoom>
        <TileLayer
          key={state.settings.mapStyle}
          url={style.url}
          attribution={style.attribution}
          maxZoom={style.maxZoom}
          maxNativeZoom={style.maxNativeZoom}
          subdomains={style.subdomains}
        />
        <FitBoundsOnLoad trackId={state.track?.id ?? null} />
        <DeselectOnMapClick />
        <RoutePolyline />
        <ZoneSegments />
        <WindArrows />
        <HoverPositionMarker />
        <FeedMarkerPins />
      </MapContainer>
      <MapStyleSwitch />
      <WindLegend />
      <Inspector />
      <ImportPanel />
    </div>
  )
}
