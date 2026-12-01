import type { MapStyleId } from '../types/track'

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
  /** Drawn over the base tiles, e.g. hillshade to bring out the relief. */
  overlay?: TileSource
}

/** Free, no-API-key raster tile sources, for low-volume personal use, not a production CDN.
 * If this app ever grows beyond personal use, switch to a paid provider (MapTiler,
 * Thunderforest, Stadia Maps). */
export const MAP_STYLES: Record<MapStyleId, MapStyleConfig> = {
  road: {
    label: 'Asfalto',
    url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    maxZoom: 19,
    subdomains: 'abc',
    className: 'tiles-muted',
  },
  trail: {
    label: 'Trail',
    url: 'https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png',
    attribution:
      'Map data: &copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors, SRTM | Map style: &copy; <a href="https://opentopomap.org">OpenTopoMap</a> (<a href="https://creativecommons.org/licenses/by-sa/3.0/">CC-BY-SA</a>)',
    maxZoom: 17,
    maxNativeZoom: 17,
    subdomains: 'abc',
    // Esri's world hillshade, multiplied over the topo map, deepens the relief everywhere.
    overlay: {
      url: 'https://server.arcgisonline.com/ArcGIS/rest/services/Elevation/World_Hillshade/MapServer/tile/{z}/{y}/{x}',
      attribution: 'Relieve: Esri, USGS, NGA, NASA',
      maxZoom: 17,
      maxNativeZoom: 16,
      className: 'tiles-hillshade',
      opacity: 0.45,
    },
  },
  ign: {
    label: 'IGN',
    // The national topographic map (MTN) of the Instituto Geográfico Nacional: contours, relief,
    // paths and springs in detail. Spain only.
    url: 'https://www.ign.es/wmts/mapa-raster?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=MTN&STYLE=default&TILEMATRIXSET=GoogleMapsCompatible&TILEMATRIX={z}&TILEROW={y}&TILECOL={x}&FORMAT=image/jpeg',
    attribution:
      'Mapa: &copy; <a href="https://www.ign.es">Instituto Geográfico Nacional de España</a> (CC BY 4.0)',
    maxZoom: 18,
    maxNativeZoom: 18,
  },
}

/** A saved style that no longer exists falls back to the road map. */
export function mapStyleOf(id: string): MapStyleConfig {
  return MAP_STYLES[id as MapStyleId] ?? MAP_STYLES.road
}
