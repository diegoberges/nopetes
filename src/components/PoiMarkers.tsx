import L from 'leaflet'
import { useMemo } from 'react'
import { Marker, Popup, Tooltip } from 'react-leaflet'
import { formatElevation } from '../lib/pace'
import { poiLabel, type Poi, type PoiKind } from '../lib/pois'
import { usePois } from '../lib/usePois'
import { useTrackContext } from '../state/TrackContext'
import { poiLayerOn, poiSvg } from './poiMarks'

/** Fixed size scale, the same on map and profile: planned feeds (22-30px, FeedMarkerPins) >
 * summits, passes and shelters (14px) > fountains (11px on a 16px disc). */
const SIZE: Record<PoiKind, number> = { water: 11, peak: 14, pass: 14, shelter: 14 }

function poiIcon(kind: PoiKind): L.DivIcon {
  const size = SIZE[kind]
  // Water sits on a small white disc so the hollow drop reads on any map.
  const html =
    kind === 'water'
      ? `<div class="flex h-4 w-4 items-center justify-center rounded-full bg-white shadow-[0_1px_2px_rgba(0,0,0,.35)]">${poiSvg(kind, size)}</div>`
      : `<div style="filter:drop-shadow(0 0 1.5px #fff) drop-shadow(0 0 1px #fff)">${poiSvg(kind, size)}</div>`
  const box = kind === 'water' ? 16 : size
  return L.divIcon({ html, className: '', iconSize: [box, box], iconAnchor: [box / 2, box / 2] })
}

/** Water sources, summits and passes along the route, from OpenStreetMap. Hover for the name;
 * a water source opens a card that can add it to the plan as a drink. */
export function PoiMarkers() {
  const { pois } = usePois()
  const { state } = useTrackContext()
  const layers = state.settings.mapLayers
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
        <Marker key={poi.id} position={[poi.lat, poi.lon]} icon={icons[poi.kind]} keyboard={false}>
          {poi.kind === 'water' ? (
            // Pans the map so the card clears the style switch (top-right) and the zoom (top-left).
            <Popup
              closeButton={false}
              className="poi-popup"
              autoPanPaddingTopLeft={[56, 60]}
              autoPanPaddingBottomRight={[16, 40]}
            >
              <WaterCard poi={poi} />
            </Popup>
          ) : (
            <Tooltip direction="top" offset={[0, -8]}>
              <span className="text-xs">
                <span className="font-semibold text-ink">{poiLabel(poi)}</span>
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

function WaterCard({ poi }: Readonly<{ poi: Poi }>) {
  const { dispatch } = useTrackContext()
  return (
    <div className="min-w-48 space-y-2 font-sans text-xs text-gray-700">
      <div>
        <p className="text-sm font-semibold text-gray-900">{poiLabel(poi)}</p>
        <p className="text-gray-600">
          km {(poi.distance / 1000).toFixed(1)} · a {poi.offset} m de la ruta
        </p>
        <p className="mt-1 text-[11px] text-gray-500">
          Según OpenStreetMap: comprueba que corre antes de contar con ella.
        </p>
      </div>
      <button
        type="button"
        onClick={() =>
          dispatch({
            type: 'ADD_MARKER',
            marker: {
              id: crypto.randomUUID(),
              type: 'drink',
              distanceMeters: poi.distance,
              label: poi.name ?? 'Fuente',
            },
          })
        }
        className="label-caps w-full border border-ink bg-ink px-2.5 py-2 text-[11px] text-white hover:bg-gray-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
      >
        Añadir como avituallamiento de agua
      </button>
    </div>
  )
}
