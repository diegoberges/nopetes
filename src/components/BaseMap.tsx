import { useEffect, useState } from 'react'
import { TileLayer, useMap } from 'react-leaflet'
import type { MapStyleConfig, TileSource } from '../lib/mapStyles'

/** The base map under everything: a vector style through MapLibre (loaded only when one is
 * shown, it is a large library), or raster tiles that hand over to a fallback source when they
 * keep failing. */
export function BaseMap({ style, styleId }: Readonly<{ style: MapStyleConfig; styleId: string }>) {
  if (style.vectorStyle)
    return <VectorBase key={styleId} styleUrl={style.vectorStyle} attribution={style.attribution} />
  return <RasterBase key={styleId} style={style} />
}

function VectorBase({ styleUrl, attribution }: Readonly<{ styleUrl: string; attribution: string }>) {
  const map = useMap()
  useEffect(() => {
    let layer: L.Layer | null = null
    let cancelled = false
    void (async () => {
      const [{ setWorkerUrl }, { default: workerUrl }, { maplibreGL }] = await Promise.all([
        import('maplibre-gl'),
        // MapLibre draws in a web worker; bundled by Vite with its imports, so it is found in dev
        // and in the build alike.
        import('maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url'),
        import('@maplibre/maplibre-gl-leaflet'),
        import('maplibre-gl/dist/maplibre-gl.css'),
      ])
      setWorkerUrl(workerUrl)
      if (cancelled) return
      layer = maplibreGL({ style: styleUrl, attribution } as Parameters<typeof maplibreGL>[0])
      layer.addTo(map)
    })()
    return () => {
      cancelled = true
      if (layer) map.removeLayer(layer)
      // The MapLibre layer leaves its credit behind on removal: take it off by hand.
      map.attributionControl?.removeAttribution(attribution)
    }
  }, [map, styleUrl, attribution])
  return null
}

/** After this many failed tiles the main source is taken as unavailable here. */
const FAILURES_BEFORE_FALLBACK = 4

function RasterBase({ style }: Readonly<{ style: MapStyleConfig }>) {
  const [failed, setFailed] = useState(0)
  const source: TileSource = style.fallback && failed >= FAILURES_BEFORE_FALLBACK ? style.fallback : style
  return (
    <TileLayer
      key={source.url}
      url={source.url}
      attribution={source.attribution}
      maxZoom={source.maxZoom}
      maxNativeZoom={source.maxNativeZoom}
      // Leaflet breaks on an explicit `subdomains: undefined`.
      {...(source.subdomains ? { subdomains: source.subdomains } : {})}
      className={source.className}
      eventHandlers={
        source === style && style.fallback ? { tileerror: () => setFailed((n) => n + 1) } : undefined
      }
    />
  )
}
