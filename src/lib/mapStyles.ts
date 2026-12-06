import type { MapStyleId } from '../types/track'
import { t } from '../i18n'

export interface TileSource {
  url: string
  attribution: string
  maxZoom: number
  maxNativeZoom?: number
  subdomains?: string
  /** CSS class on the layer, for per-style treatment (see index.css). */
  className?: string
  opacity?: number
}

export interface MapStyleConfig extends TileSource {
  label: string
  /** A vector style (MapLibre) drawn instead of the raster `url`. */
  vectorStyle?: string
  /** Raster tiles to fall back to when the main ones keep failing (e.g. a provider that
   * refuses the domain). */
  fallback?: TileSource
}

/** Standard OpenStreetMap raster tiles: fallback for the road map when WebGL2 is unavailable. */
const OPEN_STREET_MAP: TileSource = {
  url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
  attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
  maxZoom: 19,
  maxNativeZoom: 19,
}

/** OpenTopoMap: no key, the trail map's fallback. */
const OPEN_TOPO_MAP: TileSource = {
  url: 'https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png',
  attribution:
    'Map data: &copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors, SRTM | Map style: &copy; <a href="https://opentopomap.org">OpenTopoMap</a> (<a href="https://creativecommons.org/licenses/by-sa/3.0/">CC-BY-SA</a>)',
  maxZoom: 17,
  maxNativeZoom: 17,
  subdomains: 'abc',
}

/** Esri's world hillshade, multiplied over any base map to bring out the relief (the "Relieve"
 * layer). Stronger over the road map, which has no relief of its own. */
export const RELIEF_OVERLAY: TileSource = {
  url: 'https://server.arcgisonline.com/ArcGIS/rest/services/Elevation/World_Hillshade/MapServer/tile/{z}/{y}/{x}',
  attribution: `${t('Relieve')}: Esri, USGS, NGA, NASA`,
  maxZoom: 19,
  maxNativeZoom: 16,
  className: 'tiles-hillshade',
  opacity: 0.45,
}

/** The base maps.
 * - Asfalto: OpenFreeMap Liberty, vector, free with no key and no limits.
 * - Trail: Stadia Maps Outdoors (trails, summits), free for non-commercial use; on a public
 *   domain Stadia needs that domain registered in a Stadia account (no key in the code). If
 *   its tiles keep failing, OpenTopoMap takes over. */
export const MAP_STYLES: Record<MapStyleId, MapStyleConfig> = {
  road: {
    label: t('Asfalto'),
    url: '',
    vectorStyle: 'https://tiles.openfreemap.org/styles/liberty',
    attribution:
      '<a href="https://openfreemap.org">OpenFreeMap</a> &copy; <a href="https://www.openmaptiles.org/">OpenMapTiles</a> &copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    maxZoom: 19,
    fallback: OPEN_STREET_MAP,
  },
  trail: {
    label: 'Trail',
    url: 'https://tiles.stadiamaps.com/tiles/outdoors/{z}/{x}/{y}{r}.png',
    attribution:
      '&copy; <a href="https://stadiamaps.com/">Stadia Maps</a> &copy; <a href="https://openmaptiles.org/">OpenMapTiles</a> &copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    maxZoom: 19,
    maxNativeZoom: 20,
    fallback: OPEN_TOPO_MAP,
  },
}

/** A saved style that no longer exists falls back to the road map. */
export function mapStyleOf(id: string): MapStyleConfig {
  return MAP_STYLES[id as MapStyleId] ?? MAP_STYLES.road
}
