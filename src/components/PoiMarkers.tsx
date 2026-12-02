import L from 'leaflet'
import { useMemo } from 'react'
import { Marker, Tooltip } from 'react-leaflet'
import { formatElevation } from '../lib/pace'
import { poiLabel, type PoiKind } from '../lib/pois'
import { usePois } from '../lib/usePois'
import { useTrackContext } from '../state/TrackContext'
import { poiLayerOn, poiSvg } from './poiMarks'

/** Fixed size scale, the same on map and profile: planned feeds (22-30px, FeedMarkerPins) >
 * summits, passes and shelters (14px) > fountains (11px on a 16px disc). */
const SIZE: Record<PoiKind, number> = { water: 11, peak: 14, pass: 14, shelter: 14 }

function poiIcon(kind: PoiKind, selected = false): L.DivIcon {
  const size = SIZE[kind]
  // Water sits on a small white disc so the hollow drop reads on any map; selected, it takes
  // the tape-red ring of every selected mark.
  const ring = selected
    ? 'box-shadow:0 0 0 2px #fff,0 0 0 4px #d22630;'
    : 'box-shadow:0 1px 2px rgba(0,0,0,.35);'
  const html =
    kind === 'water'
      ? `<div style="${ring}" class="flex h-4 w-4 items-center justify-center rounded-full bg-white">${poiSvg(kind, size)}</div>`
      : `<div style="filter:drop-shadow(0 0 1.5px #fff) drop-shadow(0 0 1px #fff)">${poiSvg(kind, size)}</div>`
  const box = kind === 'water' ? 16 : size
  return L.divIcon({ html, className: '', iconSize: [box, box], iconAnchor: [box / 2, box / 2] })
}

/** Water sources, summits, passes and shelters along the route, from OpenStreetMap. Hover for
 * the name; a water source opens in the inspector, which can add it to the plan as a drink. */
export function PoiMarkers() {
  const { pois } = usePois()
  const { state, dispatch } = useTrackContext()
  const layers = state.settings.mapLayers
  const selectedId = state.ui.selection?.kind === 'poi' ? state.ui.selection.id : null
  const selectedWaterIcon = useMemo(() => poiIcon('water', true), [])
  const icons = useMemo(
    () => ({
      water: poiIcon('water'),
      peak: poiIcon('peak'),
      pass: poiIcon('pass'),
      shelter: poiIcon('shelter'),
    }),
    [],
  )
  const shown = pois.filter((p) => poiLayerOn(p.kind, layers))
  return (
    <>
      {shown.map((poi) => (
        <Marker
          key={poi.id}
          position={[poi.lat, poi.lon]}
          icon={poi.id === selectedId ? selectedWaterIcon : icons[poi.kind]}
          zIndexOffset={poi.id === selectedId ? 1000 : 0}
          keyboard={false}
          // Names the point for screen readers (Leaflet sets it as the marker's title and alt).
          title={`${poiLabel(poi)}, km ${(poi.distance / 1000).toFixed(1)}`}
          alt={poiLabel(poi)}
          // A water source opens in the inspector (a sheet on a phone), like the plan's items.
          eventHandlers={
            poi.kind === 'water'
              ? { click: () => dispatch({ type: 'SELECT', selection: { kind: 'poi', id: poi.id } }) }
              : undefined
          }
        >
          {poi.kind === 'water' ? null : (
            <Tooltip direction="top" offset={[0, -8]} opacity={1}>
              <span className="text-xs">
                <span className="label-caps text-ink">{poiLabel(poi)}</span>
                {poi.ele !== undefined && (
                  <span className="text-gray-600"> · {formatElevation(poi.ele)}</span>
                )}
                <span className="text-gray-600"> · km {(poi.distance / 1000).toFixed(1)}</span>
              </span>
            </Tooltip>
          )}
        </Marker>
      ))}
    </>
  )
}
