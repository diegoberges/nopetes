import { Suspense, lazy, useEffect } from 'react'
import { FirstSteps, TIMELINE_PROFILE_BAND_HEIGHT, TIMELINE_SECTION_CLASS } from './components/FirstSteps'
import { GpxDropZone } from './components/GpxDropZone'
import { MapView } from './components/MapView'
import { SHORTCUTS_POPOVER_ID } from './components/ShortcutsHelp'
import { RouteChangeDialog } from './components/RouteChangeDialog'
import { TopBar } from './components/TopBar'

const Timeline = lazy(() => import('./components/Timeline').then((m) => ({ default: m.Timeline })))
const PlansDrawer = lazy(() => import('./components/PlansDrawer').then((m) => ({ default: m.PlansDrawer })))
import { usePlans } from './state/PlansContext'
import { PlansProvider } from './state/PlansProvider'
import { useStrava } from './state/StravaContext'
import { useTrackContext } from './state/TrackContext'
import { StravaProvider } from './state/StravaProvider'
import { TrackProvider } from './state/TrackProvider'
import { WeatherProvider } from './state/WeatherProvider'
import { t } from './i18n'

/** Esc closes the import panel, cancels the active tool or closes the inspector; Delete/Backspace removes the selected
 * zone or marker; Cmd/Ctrl+Z undoes the last change to the route or plan; ? shows the shortcuts (all ignored while typing in an input, which
 * keeps its own text undo). */
function useKeyboardShortcuts() {
  const { state, dispatch } = useTrackContext()
  const { status: stravaStatus } = useStrava()
  const { drawerOpen, setDrawerOpen, saveNow } = usePlans()
  const { selection, tool } = state.ui
  const importPanelOpen = state.ui.importPanelOpen
  const choosingPlan = state.ui.pendingRoute !== null
  const hasTrack = Boolean(state.track)

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      // The route change question is modal: its own keys (Tab, Enter, Esc) are the only ones.
      if (choosingPlan) return
      if ((e.metaKey || e.ctrlKey) && !e.shiftKey && e.key.toLowerCase() === 's') {
        if (stravaStatus === 'connected' && hasTrack) {
          e.preventDefault()
          void saveNow()
        }
        return
      }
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
        if (drawerOpen) {
          setDrawerOpen(false)
        } else if (importPanelOpen) {
          dispatch({ type: 'SET_IMPORT_PANEL_OPEN', open: false })
          // Back to what opens it ("Cambiar ruta", or the welcome's "Importar ruta": the one
          // shown at this width, as a phone and a desk place it differently).
          requestAnimationFrame(() =>
            requestAnimationFrame(() =>
              [...document.querySelectorAll<HTMLElement>('[data-import-opener]')]
                .find((el) => el.getClientRects().length > 0)
                ?.focus(),
            ),
          )
        } else if (tool) dispatch({ type: 'SET_TOOL', tool: null })
        else if (selection) dispatch({ type: 'SELECT', selection: null })
      } else if ((e.key === 'Delete' || e.key === 'Backspace') && selection && selection.kind !== 'poi') {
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
  }, [
    dispatch,
    stravaStatus,
    hasTrack,
    saveNow,
    drawerOpen,
    setDrawerOpen,
    importPanelOpen,
    choosingPlan,
    selection,
    tool,
  ])
}

/** The page's own title, as index.html sets it for search engines and shared links. */
const DEFAULT_TITLE = document.title

function PlannerLayout() {
  useKeyboardShortcuts()
  const { state } = useTrackContext()
  const { drawerOpen } = usePlans()
  const hasTrack = Boolean(state.track)
  const activeTitle = state.planName || state.track?.name

  useEffect(() => {
    // With a plan open the tab leads with its name; without one it keeps index.html's title.
    document.title = activeTitle ? `${activeTitle} · No Petes` : DEFAULT_TITLE
  }, [activeTitle])
  return (
    <div className="flex h-dvh flex-col overflow-hidden">
      {/* First Tab stop, once there is a plan: jump past the figures, map and layers to it. */}
      {hasTrack && (
        <a
          href="#band-tab-plan"
          onClick={(e) => {
            e.preventDefault()
            const row = document.querySelector<HTMLElement>('tbody tr[tabindex="0"]')
            ;(row ?? document.getElementById('band-tab-plan'))?.focus()
          }}
          className="label-caps sr-only z-[3000] bg-hivis px-3 py-2 text-xs text-ink focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
        >
          {t('Ir al plan')}
        </a>
      )}
      <TopBar />
      {/* The course and the plan: the page's main region for assistive tech. */}
      <main className="contents">
        <MapView />
        {hasTrack ? (
          <Suspense
            fallback={<section className={`${TIMELINE_SECTION_CLASS} ${TIMELINE_PROFILE_BAND_HEIGHT}`} />}
          >
            <Timeline />
          </Suspense>
        ) : (
          <FirstSteps />
        )}
      </main>
      {drawerOpen && (
        <Suspense fallback={null}>
          <PlansDrawer />
        </Suspense>
      )}
      <GpxDropZone />
      <RouteChangeDialog />
    </div>
  )
}

export default function App() {
  return (
    <StravaProvider>
      <TrackProvider>
        <PlansProvider>
          <WeatherProvider>
            <PlannerLayout />
          </WeatherProvider>
        </PlansProvider>
      </TrackProvider>
    </StravaProvider>
  )
}
