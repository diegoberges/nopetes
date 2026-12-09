// @vitest-environment jsdom
import { act, createElement } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { initialAppState } from '../state/trackReducer'
import gpx from '../../public/examples/pedriza.gpx?raw'
import { useOpenExample, type OpenExampleStatus } from './useOpenExample'

const dispatch = vi.fn()
vi.mock('../state/TrackContext', () => ({
  useTrackContext: () => ({ state: initialAppState, dispatch }),
}))

// React's act() needs this flag outside a test renderer.
;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

/** Renders the hook in a bare component and hands back its latest value. */
function renderOpenExample() {
  const latest: { current: { open: () => Promise<void>; status: OpenExampleStatus } | null } = {
    current: null,
  }
  function Probe() {
    latest.current = useOpenExample()
    return null
  }
  const root = createRoot(document.createElement('div'))
  act(() => root.render(createElement(Probe)))
  return { latest, unmount: () => act(() => root.unmount()) }
}

describe('useOpenExample', () => {
  beforeEach(() => dispatch.mockClear())
  afterEach(() => vi.unstubAllGlobals())

  it('downloads the example and loads it as a filled-in plan', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(gpx))
    vi.stubGlobal('fetch', fetchMock)
    const { latest, unmount } = renderOpenExample()
    expect(latest.current?.status).toBe('idle')

    await act(() => latest.current!.open())

    expect(fetchMock).toHaveBeenCalledWith('/examples/pedriza.gpx')
    expect(dispatch).toHaveBeenCalledTimes(1)
    const action = dispatch.mock.calls[0][0]
    expect(action.type).toBe('LOAD_SAVED_PLAN')
    expect(action.planNotes).toBe('')
    expect(action.markers).toHaveLength(3)
    unmount()
  })

  it('reports an error and loads nothing when the download fails', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('', { status: 404 })))
    const { latest, unmount } = renderOpenExample()

    await act(() => latest.current!.open())

    expect(latest.current?.status).toBe('error')
    expect(dispatch).not.toHaveBeenCalled()
    unmount()
  })
})
