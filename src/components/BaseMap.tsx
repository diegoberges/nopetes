import { useEffect, useState } from 'react'
import { TileLayer, useMap } from 'react-leaflet'
import type { MapStyleConfig, TileSource } from '../lib/mapStyles'
import { locale } from '../i18n'

let webgl2Supported: boolean | null = null

/** Checks once whether the browser can create a WebGL2 context (required by MapLibre GL). */
function supportsWebGL2(): boolean {
  if (webgl2Supported !== null) return webgl2Supported
  try {
    const canvas = document.createElement('canvas')
    webgl2Supported = Boolean(canvas.getContext('webgl2'))
  } catch {
    webgl2Supported = false
  }
  return webgl2Supported
}

/** The base map under everything: a vector style through MapLibre (loaded only when one is
 * shown and WebGL2 is available, it is a large library), or raster tiles that hand over to a
 * fallback source when they keep failing. */
export function BaseMap({ style, styleId }: Readonly<{ style: MapStyleConfig; styleId: string }>) {
  const [vectorFailed, setVectorFailed] = useState(false)
  if (style.vectorStyle && !vectorFailed && supportsWebGL2()) {
    return (
      <VectorBase
        key={styleId}
        styleUrl={style.vectorStyle}
        attribution={style.attribution}
        onError={setVectorFailed}
      />
    )
  }
  const rasterStyle: MapStyleConfig = style.url ? style : { ...style, ...(style.fallback ?? {}) }
  if (!rasterStyle.url) return null
  return <RasterBase key={styleId} style={rasterStyle} />
}

function VectorBase({
  styleUrl,
  attribution,
  onError,
}: Readonly<{ styleUrl: string; attribution: string; onError: (failed: boolean) => void }>) {
  const map = useMap()
  useEffect(() => {
    let layer: ReturnType<typeof import('@maplibre/maplibre-gl-leaflet').maplibreGL> | null = null
    let cancelled = false
    void (async () => {
      try {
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
        // A fixed credit (not the one the plugin reads from the style once it loads), so Leaflet
        // takes off exactly what it put on when the layer goes.
        layer = maplibreGL({ style: styleUrl, attributionControl: { customAttribution: attribution } })
        layer.addTo(map)
        // Place names in Spanish where OpenStreetMap has them ("España", not "Spain").
        const gl = layer.getMaplibreMap()
        gl.once('load', () => {
          for (const l of gl.getStyle().layers ?? []) {
            // Only labels that show a name: road shields show their number ("ref") and keep it.
            const field = l.type === 'symbol' ? gl.getLayoutProperty(l.id, 'text-field') : undefined
            if (field !== undefined && JSON.stringify(field).includes('name')) {
              gl.setLayoutProperty(l.id, 'text-field', [
                'coalesce',
                ['get', `name:${locale}`],
                ['get', 'name:latin'],
                ['get', 'name'],
              ])
            }
          }
        })
      } catch {
        if (!cancelled) onError(true)
      }
    })()
    return () => {
      cancelled = true
      if (layer) map.removeLayer(layer)
    }
  }, [map, styleUrl, attribution, onError])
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
