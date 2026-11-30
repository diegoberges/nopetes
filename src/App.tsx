import { useEffect } from 'react'
import { ImportPanel } from './components/ImportPanel'
import { MapView } from './components/MapView'
import { Timeline } from './components/Timeline'
import { TopBar } from './components/TopBar'
import { useTrackContext } from './state/TrackContext'
import { TrackProvider } from './state/TrackProvider'

/** Esc cancels the active tool / closes the inspector; Delete/Backspace removes the selected
 * zone or marker (ignored while typing in an input). */
function useKeyboardShortcuts() {
  const { state, dispatch } = useTrackContext()
  const { selection, tool } = state.ui

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable))
        return
      if (e.key === 'Escape') {
        if (tool) dispatch({ type: 'SET_TOOL', tool: null })
        else if (selection) dispatch({ type: 'SELECT', selection: null })
      } else if ((e.key === 'Delete' || e.key === 'Backspace') && selection) {
        e.preventDefault()
        dispatch(
          selection.kind === 'zone'
            ? { type: 'REMOVE_ZONE', id: selection.id }
            : { type: 'REMOVE_MARKER', id: selection.id },
        )
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [dispatch, selection, tool])
}

function PlannerLayout() {
  useKeyboardShortcuts()
  return (
    <div className="flex h-dvh flex-col overflow-hidden">
      <TopBar />
      <MapView />
      <Timeline />
      <ImportPanel />
    </div>
  )
}

export default function App() {
  return (
    <TrackProvider>
      <PlannerLayout />
    </TrackProvider>
  )
}
