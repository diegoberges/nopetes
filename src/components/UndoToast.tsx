import { useEffect } from 'react'
import { useTrackContext } from '../state/TrackContext'
import { CloseButton } from './icons'
import { t } from '../i18n'

const NOTICE_MS = 6000

/** Small notice at the bottom of the map after an action that can be undone, with the undo
 * button (Cmd/Ctrl+Z does the same). Announced politely to screen readers. */
export function UndoToast() {
  const { state, dispatch } = useTrackContext()
  const notice = state.ui.notice
  const canUndo = state.history.length > 0

  useEffect(() => {
    if (!notice) return
    const timer = window.setTimeout(() => dispatch({ type: 'DISMISS_NOTICE' }), NOTICE_MS)
    return () => window.clearTimeout(timer)
  }, [notice, dispatch])

  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none absolute bottom-9 left-1/2 z-[1100] w-max max-w-[calc(100%-1.5rem)] -translate-x-1/2"
    >
      {notice && (
        <div className="pointer-events-auto flex items-center gap-3 border border-ink bg-white py-1 pr-1 pl-3 text-xs text-ink">
          <span>
            {notice.struck && (
              <>
                <s className="label-caps text-[11px] decoration-tape decoration-2">{notice.struck}</s>{' '}
              </>
            )}
            {notice.text}
          </span>
          {canUndo && (
            <button
              type="button"
              onClick={() => dispatch({ type: 'UNDO' })}
              className="label-caps border-l border-gray-200 px-3 py-1 text-[11px] whitespace-nowrap pointer-coarse:min-h-11 text-ink hover:text-tape focus-visible:outline-2 focus-visible:outline-ink"
            >
              {notice.undone ? t('Deshacer otro') : t('Deshacer')}
            </button>
          )}
          <CloseButton label={t('Cerrar aviso')} onClick={() => dispatch({ type: 'DISMISS_NOTICE' })} />
        </div>
      )}
    </div>
  )
}
