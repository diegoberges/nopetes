import { useEffect, useRef, useState } from 'react'
import { isGpxFile, trackFromGpxFile } from '../lib/gpxFile'
import { useTrackContext } from '../state/TrackContext'

const ERROR_MS = 6000

/** Drop a .gpx anywhere on the page to load it. Over an existing route it works like
 * "Cambiar ruta": the plan is kept and it can be undone. */
export function GpxDropZone() {
  const { state, dispatch } = useTrackContext()
  const [dragging, setDragging] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const depth = useRef(0)
  const hasTrack = state.track !== null

  useEffect(() => {
    const carriesFiles = (e: DragEvent) => e.dataTransfer?.types.includes('Files') ?? false
    function onEnter(e: DragEvent) {
      if (!carriesFiles(e)) return
      depth.current += 1
      setDragging(true)
    }
    function onLeave(e: DragEvent) {
      if (!carriesFiles(e)) return
      depth.current = Math.max(0, depth.current - 1)
      if (depth.current === 0) setDragging(false)
    }
    function onOver(e: DragEvent) {
      if (carriesFiles(e)) e.preventDefault()
    }
    async function onDrop(e: DragEvent) {
      if (!carriesFiles(e)) return
      e.preventDefault()
      depth.current = 0
      setDragging(false)
      const file = [...(e.dataTransfer?.files ?? [])].find(isGpxFile)
      if (!file) {
        setError('Solo se pueden cargar archivos .gpx')
        return
      }
      try {
        dispatch({ type: 'LOAD_TRACK', track: await trackFromGpxFile(file) })
        dispatch({ type: 'SET_IMPORT_PANEL_OPEN', open: false })
        setError(null)
      } catch (err) {
        setError(err instanceof Error ? err.message : 'No se pudo leer el archivo GPX.')
      }
    }
    window.addEventListener('dragenter', onEnter)
    window.addEventListener('dragleave', onLeave)
    window.addEventListener('dragover', onOver)
    window.addEventListener('drop', onDrop)
    return () => {
      window.removeEventListener('dragenter', onEnter)
      window.removeEventListener('dragleave', onLeave)
      window.removeEventListener('dragover', onOver)
      window.removeEventListener('drop', onDrop)
    }
  }, [dispatch])

  useEffect(() => {
    if (!error) return
    const t = window.setTimeout(() => setError(null), ERROR_MS)
    return () => window.clearTimeout(t)
  }, [error])

  return (
    <>
      {dragging && (
        <div className="pointer-events-none fixed inset-3 z-[2000] flex items-center justify-center rounded-xl border-2 border-dashed border-blue-500 bg-white/85">
          <div className="text-center">
            <p className="text-base font-semibold text-gray-900">
              Suelta el archivo .gpx para cargar la ruta
            </p>
            {hasTrack && (
              <p className="mt-1 text-sm text-gray-600">
                Tus zonas y avituallamientos se mantienen. Puedes deshacerlo.
              </p>
            )}
          </div>
        </div>
      )}
      {error && (
        <p
          role="alert"
          className="fixed top-16 left-1/2 z-[2000] -translate-x-1/2 rounded-lg border border-red-200 bg-white px-3 py-2 text-xs text-red-700 shadow-lg"
        >
          {error}
        </p>
      )}
    </>
  )
}
