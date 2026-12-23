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
import { mapStyleOf, RELIEF_OVERLAY } from '../lib/mapStyles'
import { segmentGrades } from '../lib/terrain'
import { GRADE_BANDS, GRADE_COLOR_WINDOW_METERS, gradeRuns } from './gradeColors'
import { useTrackContext } from '../state/TrackContext'
import type { FeedMarker, Track } from '../types/track'
import { FEED_MARKER_STYLE, feedIconSvg } from './feedMarkers'
import { ImportPanel } from './ImportPanel'
import { UndoToast } from './UndoToast'
import { PointCard } from './PointCard'
import { PoiMarkers } from './PoiMarkers'
import { IntakeMarkers } from './IntakeMarkers'
import { WindArrows } from './WindArrows'
import { WindLegend } from './WindLegend'
import { usePointInfo } from '../lib/usePointInfo'
import { Inspector } from './Inspector'
import { MapLayersCard } from './MapLayersCard'
import { BaseMap } from './BaseMap'
import { ExamplePreview } from './ExamplePreview'
import { EXAMPLE_BOUNDS } from '../lib/exampleTrace'
import { t } from '../i18n'
import { formatKmShort } from '../lib/pace'

function feedIcon(type: FeedMarker['type'], selected: boolean): L.DivIcon {
  const { color } = FEED_MARKER_STYLE[type]
  const size = selected ? 30 : 24
  const ring = selected
    ? 'box-shadow:0 0 0 3px #fff,0 0 0 5px #d22630;'
    : 'box-shadow:0 1px 3px rgba(0,0,0,.35);'
  return L.divIcon({
    html: `<div style="width:${size}px;height:${size}px;background:${color};${ring}" class="flex items-center justify-center rounded-full border-2 border-white">${feedIconSvg(type, selected ? 16 : 13, '#fff')}</div>`,
    className: '',
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  })
}

function fitRoute(map: L.Map, track: Track, options: L.FitBoundsOptions = {}) {
  map.fitBounds(L.latLngBounds(track.points.map((p): [number, number] => [p.lat, p.lon])), {
    padding: [24, 24],
    ...options,
  })
}

/** Whether the runner has panned or zoomed the map by hand since the route was last framed
 * (Leaflet's own move events don't tell a hand from code). */
function trackHandMoves(map: L.Map): {
  moved: () => boolean
  reset: () => void
  stop: () => void
} {
  let moved = false
  const container = map.getContainer()
  const onHand = (e: Event) => {
    const target = e.target as Element
    if (target.closest('.fit-route')) moved = false
    else if (e.type !== 'click' || target.closest('.leaflet-control-zoom')) moved = true
  }
  const onTouch = (e: TouchEvent) => {
    if (e.touches.length > 1) moved = true
  }
  const onDrag = () => {
    moved = true
  }
  const events = ['wheel', 'dblclick', 'click']
  // Capture: Leaflet stops these events on its own controls.
  for (const type of events) container.addEventListener(type, onHand, { capture: true, passive: true })
  container.addEventListener('touchstart', onTouch, { capture: true, passive: true })
  map.on('dragstart', onDrag)
  return {
    moved: () => moved,
    reset: () => {
      moved = false
    },
    stop: () => {
      for (const type of events) container.removeEventListener(type, onHand, { capture: true })
      container.removeEventListener('touchstart', onTouch, { capture: true })
      map.off('dragstart', onDrag)
    },
  }
}

/** "Ver ruta entera", under the zoom buttons: the way back after zooming in or panning off. */
function FitRouteControl() {
  const map = useMap()
  const track = useTrackContext().state.track
  useEffect(() => {
    if (!track || track.points.length === 0) return
    const control = new L.Control({ position: 'topleft' })
    control.onAdd = () => {
      const box = L.DomUtil.create('div', 'leaflet-bar')
      const button = L.DomUtil.create('button', 'fit-route', box)
      button.type = 'button'
      button.title = t('Ver ruta entera')
      button.setAttribute('aria-label', t('Ver ruta entera'))
      button.innerHTML =
        '<svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="square" aria-hidden="true"><path d="M2.5 5.5v-3h3M10.5 2.5h3v3M13.5 10.5v3h-3M5.5 13.5h-3v-3"/></svg>'
      L.DomEvent.disableClickPropagation(box)
      L.DomEvent.on(button, 'click', () => fitRoute(map, track))
      return box
    }
    control.addTo(map)
    return () => {
      control.remove()
    }
  }, [map, track])
  return null
}

/** Fits the map view to the track's bounds whenever a new track is loaded. */
function FitBoundsOnLoad({ trackId }: Readonly<{ trackId: string | null }>) {
  const map = useMap()
  const { state } = useTrackContext()

  useEffect(() => {
    if (!state.track || state.track.points.length === 0) return
    // A map strip (a phone's Plan tab) starts at the start, up close; a full map frames it all.
    if (isStrip(map)) {
      const start = state.track.points[0]
      map.setView([start.lat, start.lon], STRIP_ZOOM, { animate: false })
      return
    }
    fitRoute(map, state.track)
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

/** The route drawn in the profile's grade colours, so each climb and descent can be found on
 * the course. Blocks are merged the same way as on the profile (at least 200 m). */
function RoutePolyline() {
  const { state } = useTrackContext()
  const hoverHandlers = useRouteHoverHandlers()
  const track = state.track

  const { positions, runs } = useMemo(() => {
    if (!track) return { positions: [] as [number, number][], runs: [] }
    const positions = track.points.map((p): [number, number] => [p.lat, p.lon])
    const grades = segmentGrades(track.points, GRADE_COLOR_WINDOW_METERS)
    const runs = gradeRuns(
      track.points.map((p) => p.distance),
      grades,
      MAP_GRADE_RUN_METERS,
    ).map((r) => ({
      key: r.start,
      color: GRADE_BANDS[r.band].mapColor,
      positions: positions.slice(r.start, r.end + 1),
    }))
    return { positions, runs }
  }, [track])

  if (positions.length === 0) return null

  return (
    <>
      {/* Dark hairline and white casing so every grade colour reads on any tile style. */}
      <Polyline
        positions={positions}
        interactive={false}
        pathOptions={{ color: '#141414', weight: 10, opacity: 0.7 }}
      />
      <Polyline
        positions={positions}
        interactive={false}
        pathOptions={{ color: '#fff', weight: 7, opacity: 0.95 }}
      />
      {runs.map((run) => (
        <Polyline
          key={run.key}
          positions={run.positions}
          eventHandlers={hoverHandlers}
          pathOptions={{ color: run.color, weight: 4, lineCap: 'butt' }}
        />
      ))}
    </>
  )
}

/** Shortest grade block drawn on the map route. */
const MAP_GRADE_RUN_METERS = 200

type CardDirection = 'top' | 'bottom' | 'left' | 'right'
/** Room the point card needs (px) before it flips to another side of the point. */
const CARD_ROOM = { above: 170, side: 110 }
const CARD_OFFSET: Record<CardDirection, [number, number]> = {
  top: [0, -10],
  bottom: [0, 10],
  left: [-10, 0],
  right: [10, 0],
}

/** The card goes above the point unless it would leave the map: then below, or to the side
 * near the left and right edges. */
function cardDirection(map: L.Map, position: { lat: number; lon: number }): CardDirection {
  const p = map.latLngToContainerPoint([position.lat, position.lon])
  const { x: width } = map.getSize()
  if (p.x < CARD_ROOM.side) return 'right'
  if (p.x > width - CARD_ROOM.side) return 'left'
  return p.y < CARD_ROOM.above ? 'bottom' : 'top'
}

/** Whether the selected feed sits at this distance (the inspector is showing it). */
function inspectsPoint(state: ReturnType<typeof useTrackContext>['state'], distance: number): boolean {
  const sel = state.ui.selection
  if (sel?.kind !== 'marker') return false
  const marker = state.markers.find((m) => m.id === sel.id)
  return marker !== undefined && Math.abs(marker.distanceMeters - distance) < 50
}

/** Highlights the point on the map matching the current hoverDistanceMeters, whichever side
 * (map or timeline) originated the hover, with a card showing timing and expected weather. */
function HoverPositionMarker() {
  const { state } = useTrackContext()
  const map = useMap()
  const info = usePointInfo(state.hoverDistanceMeters)
  if (!state.track || state.hoverDistanceMeters === null || !info) return null

  const position = interpolateAtDistance(state.track.points, state.hoverDistanceMeters)
  if (!position) return null
  const direction = cardDirection(map, position)
  // No card where the inspector already speaks for the same point: one selection, one card.
  const strip = isStrip(map) || inspectsPoint(state, state.hoverDistanceMeters)

  return (
    <CircleMarker
      center={[position.lat, position.lon]}
      radius={7}
      interactive={false}
      pathOptions={{ color: '#fff', fillColor: '#141414', fillOpacity: 1, weight: 3 }}
    >
      {!strip && (
        <Tooltip
          key={direction}
          permanent
          direction={direction}
          offset={CARD_OFFSET[direction]}
          opacity={1}
          className="point-card-tooltip"
        >
          <PointCard info={info} />
        </Tooltip>
      )}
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
            title={`${marker.label || FEED_MARKER_STYLE[marker.type].label}, km ${formatKmShort(marker.distanceMeters)}`}
            eventHandlers={{
              click: () => dispatch({ type: 'SELECT', selection: { kind: 'marker', id: marker.id } }),
            }}
          />
        )
      })}
    </>
  )
}

/** The map's height changes with the band below (the Plan tab is taller); Leaflet only
 * listens to window resizes, so tell it when its own box changes. */
function InvalidateOnResize() {
  const map = useMap()
  useEffect(() => {
    const observer = new ResizeObserver(() => map.invalidateSize({ pan: false }))
    observer.observe(map.getContainer())
    return () => observer.disconnect()
  }, [map])
  return null
}

/** Below this height the map is a strip (a phone's Plan tab): it follows the touched row up
 * close and shows the point without its card, which the row already reads out. */
const STRIP_HEIGHT_PX = 220
const STRIP_ZOOM = 14

function isStrip(map: L.Map): boolean {
  return map.getSize().y < STRIP_HEIGHT_PX
}

/** Keeps the point being read in view: when the hovered or touched point leaves the visible
 * map (a phone's Plan tab leaves the map a strip), the map pans to it. */
function FollowHoverPoint() {
  const map = useMap()
  const { state } = useTrackContext()
  const track = state.track
  const distance = state.hoverDistanceMeters
  const wasStrip = useRef(false)
  // The map changes height with the band below. Until the runner moves it by hand it keeps
  // framing the whole route, or, as a strip with nothing being read, the start up close (the
  // whole route would be an unreadable thumbnail there).
  useEffect(() => {
    if (!track || track.points.length === 0) return
    const hand = trackHandMoves(map)
    const onResize = () => {
      const strip = isStrip(map)
      const leftStrip = wasStrip.current && !strip
      wasStrip.current = strip
      if (strip) {
        // The strip takes the view over, so there is no hand-set one left to respect.
        hand.reset()
        if (state.hoverDistanceMeters !== null) return
        const start = track.points[0]
        map.setView([start.lat, start.lon], STRIP_ZOOM, { animate: false })
      } else if (leftStrip || !hand.moved()) {
        fitRoute(map, track, { animate: false })
      }
    }
    onResize()
    map.on('resize', onResize)
    return () => {
      map.off('resize', onResize)
      hand.stop()
    }
    // Only on resize or a new route; following a read point is the effect below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, track])

  useEffect(() => {
    if (!track || distance === null) return
    const at = interpolateAtDistance(track.points, distance)
    if (!at) return
    const latlng = L.latLng(at.lat, at.lon)
    // A strip of map shows the touched point close up; a full map only pans when it leaves.
    if (isStrip(map)) map.setView(latlng, Math.max(map.getZoom(), STRIP_ZOOM), { animate: true })
    else if (!map.getBounds().pad(-0.12).contains(latlng))
      map.panTo(latlng, { animate: true, duration: 0.25 })
  }, [map, track, distance])
  return null
}

/** Clicking empty map closes the inspector and, on touch, clears the tapped point (a finger
 * has no "mouse leave" to do it). */
function DeselectOnMapClick() {
  const { dispatch } = useTrackContext()
  useMapEvents({
    click: () => {
      dispatch({ type: 'SELECT', selection: null })
      dispatch({ type: 'SET_HOVER_DISTANCE', distanceMeters: null })
    },
  })
  return null
}

/** On a phone, drop Leaflet's own "Leaflet" prefix so the required tile credits fit in less
 * room (the tile providers' credits always stay). */
function CompactAttribution() {
  const map = useMap()
  useEffect(() => {
    if (window.matchMedia('(max-width: 639px)').matches) map.attributionControl.setPrefix(false)
    else
      map.attributionControl.setPrefix(
        `<a href="https://leafletjs.com" title="${t('Librería de mapas Leaflet')}">Leaflet</a>`,
      )
  }, [map])
  return null
}

/** Keyboard and screen-reader tidying for Leaflet's own chrome: the map is one named stop, the
 * zoom buttons speak Spanish, and the tile credits (links that change with the base map) are
 * skipped by Tab, so the keyboard goes from the header to the feeds and the layers card. */
function MapA11y() {
  const map = useMap()
  useEffect(() => {
    const container = map.getContainer()
    container.setAttribute('aria-label', t('Mapa de la ruta'))
    for (const [cls, label] of [
      ['.leaflet-control-zoom-in', t('Acercar')],
      ['.leaflet-control-zoom-out', t('Alejar')],
    ]) {
      const button = container.querySelector(cls)
      button?.setAttribute('title', label)
      button?.setAttribute('aria-label', label)
    }
    const credits = container.querySelector('.leaflet-control-attribution')
    if (!credits) return
    const skip = () => credits.querySelectorAll('a').forEach((a) => a.setAttribute('tabindex', '-1'))
    skip()
    const observer = new MutationObserver(skip)
    observer.observe(credits, { childList: true, subtree: true })
    return () => observer.disconnect()
  }, [map])
  return null
}

export function MapView() {
  const { state } = useTrackContext()
  const style = mapStyleOf(state.settings.mapStyle)

  return (
    <div className="relative isolate z-0 min-h-0 flex-1">
      <MapContainer bounds={EXAMPLE_BOUNDS} className="h-full w-full" scrollWheelZoom>
        <CompactAttribution />
        <MapA11y />
        <InvalidateOnResize />
        <FollowHoverPoint />
        <BaseMap style={style} styleId={state.settings.mapStyle} />
        {state.settings.mapLayers.relief && (
          <TileLayer
            key={`${state.settings.mapStyle}-relief`}
            url={RELIEF_OVERLAY.url}
            attribution={RELIEF_OVERLAY.attribution}
            maxZoom={RELIEF_OVERLAY.maxZoom}
            maxNativeZoom={RELIEF_OVERLAY.maxNativeZoom}
            className={RELIEF_OVERLAY.className}
            opacity={state.settings.mapStyle === 'road' ? 0.35 : RELIEF_OVERLAY.opacity}
          />
        )}
        <FitBoundsOnLoad trackId={state.track?.id ?? null} />
        <FitRouteControl />
        <DeselectOnMapClick />
        <RoutePolyline />
        <ExamplePreview />
        <WindArrows />
        <PoiMarkers />
        <IntakeMarkers />
        <HoverPositionMarker />
        <FeedMarkerPins />
      </MapContainer>
      <MapLayersCard />
      <WindLegend />
      <Inspector />
      <ImportPanel />
      <UndoToast />
    </div>
  )
}
