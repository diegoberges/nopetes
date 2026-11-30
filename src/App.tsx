import { useEffect } from 'react'
import { GpxDropZone } from './components/GpxDropZone'
import { MapView } from './components/MapView'
import { SHORTCUTS_POPOVER_ID } from './components/ShortcutsHelp'
import { Timeline } from './components/Timeline'
import { TopBar } from './components/TopBar'
import { useTrackContext } from './state/TrackContext'
import { StravaProvider } from './state/StravaProvider'
import { TrackProvider } from './state/TrackProvider'
import { WeatherProvider } from './state/WeatherProvider'

/** Esc closes the import panel, cancels the active tool or closes the inspector; Delete/Backspace removes the selected
 * zone or marker; Cmd/Ctrl+Z undoes the last change to the route or plan; ? shows the shortcuts (all ignored while typing in an input, which
 * keeps its own text undo). */
function useKeyboardShortcuts() {
  const { state, dispatch } = useTrackContext()
  const { selection, tool } = state.ui
  const importPanelOpen = state.ui.importPanelOpen

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable))
        return
      if ((e.metaKey || e.ctrlKey) && !e.shiftKey && e.key.toLowerCase() === 'z') {
        e.preventDefault()
        dispatch({ type: 'UNDO' })
      } else if (e.key === '?') {
        e.preventDefault()
        document.getElementById(SHORTCUTS_POPOVER_ID)?.togglePopover()
      } else if (e.key === 'Escape') {
        if (importPanelOpen) dispatch({ type: 'SET_IMPORT_PANEL_OPEN', open: false })
        else if (tool) dispatch({ type: 'SET_TOOL', tool: null })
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
  }, [dispatch, importPanelOpen, selection, tool])
}

function PlannerLayout() {
  useKeyboardShortcuts()
  return (
    <div className="flex h-dvh flex-col overflow-hidden">
      <TopBar />
      <MapView />
      <Timeline />
      <GpxDropZone />
    </div>
  )
}

export default function App() {
  return (
    <StravaProvider>
      <TrackProvider>
        <WeatherProvider>
          <PlannerLayout />
        </WeatherProvider>
      </TrackProvider>
    </StravaProvider>
  )
}
