import { useEffect } from 'react'
import { useTrackContext } from '../state/TrackContext'

const NOTICE_MS = 6000

/** Small notice at the bottom of the map after an action that can be undone, with the undo
 * button (Cmd/Ctrl+Z does the same). Announced politely to screen readers. */
export function UndoToast() {
  const { state, dispatch } = useTrackContext()
  const notice = state.ui.notice
  const canUndo = state.history.length > 0

  useEffect(() => {
    if (!notice) return
    const t = window.setTimeout(() => dispatch({ type: 'DISMISS_NOTICE' }), NOTICE_MS)
    return () => window.clearTimeout(t)
  }, [notice, dispatch])

  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none absolute bottom-9 left-1/2 z-[1100] -translate-x-1/2"
    >
      {notice && (
        <div className="pointer-events-auto flex items-center gap-3 rounded-lg border border-gray-200 bg-white py-1.5 pr-1.5 pl-3 text-xs text-gray-800 shadow-lg">
          <span>{notice.text}</span>
          {canUndo && (
            <button
              type="button"
              onClick={() => dispatch({ type: 'UNDO' })}
              className="rounded-md px-2 py-1 font-medium text-blue-700 hover:bg-blue-50 focus-visible:outline-2 focus-visible:outline-blue-600"
            >
              Deshacer
            </button>
          )}
          <button
            type="button"
            aria-label="Cerrar aviso"
            onClick={() => dispatch({ type: 'DISMISS_NOTICE' })}
            className="rounded-md p-1 text-gray-500 hover:bg-gray-100 hover:text-gray-800"
          >
            <svg viewBox="0 0 16 16" className="h-3 w-3" aria-hidden="true">
              <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" />
            </svg>
          </button>
        </div>
      )}
    </div>
  )
}
