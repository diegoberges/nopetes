// @vitest-environment jsdom
import { act, createElement } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, describe, expect, it, vi } from 'vitest'
import gpx from '../../public/examples/pedriza.gpx?raw'
import { examplePlan } from '../lib/examplePlan'
import { initialAppState } from '../state/trackReducer'
import type { AppState } from '../types/track'
import { Timeline } from './Timeline'

const state: AppState = { ...initialAppState, ...examplePlan(gpx, initialAppState.settings) }
vi.mock('../state/TrackContext', () => ({ useTrackContext: () => ({ state, dispatch: vi.fn() }) }))
vi.mock('../state/WeatherContext', () => ({
  useWeather: () => ({ status: 'idle', data: null, error: null, retry: vi.fn() }),
}))
vi.mock('../lib/usePois', () => ({ usePois: () => ({ pois: [], status: 'ready', retry: vi.fn() }) }))
;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

/** A window whose width can change, as it does when the browser lays the page out on paper. */
function stubWidth(initial: number) {
  let width = initial
  const listeners = new Set<() => void>()
  vi.stubGlobal('matchMedia', (query: string) => ({
    get matches() {
      const min = /min-width: (\d+)px/.exec(query)
      const max = /max-width: (\d+)px/.exec(query)
      return min ? width >= Number(min[1]) : max ? width <= Number(max[1]) : false
    },
    addEventListener: (_: string, fn: () => void) => listeners.add(fn),
    removeEventListener: (_: string, fn: () => void) => listeners.delete(fn),
  }))
  return (next: number) => {
    width = next
    listeners.forEach((fn) => fn())
  }
}

describe('printing', () => {
  afterEach(() => vi.unstubAllGlobals())

  it.each(['Imprimir hoja', 'Imprimir pulsera'])(
    '%s from a desktop window survives the page narrowing to paper',
    async (label) => {
      const resize = stubWidth(1440)
      vi.stubGlobal(
        'ResizeObserver',
        class {
          observe() {}
          disconnect() {}
        },
      )
      const print = vi.fn()
      vi.stubGlobal('print', print)
      const host = document.body.appendChild(document.createElement('div'))
      const root = createRoot(host)
      act(() => root.render(createElement(Timeline)))
      act(() => host.querySelector<HTMLElement>('#band-tab-plan')!.click())

      const button = [...host.querySelectorAll('button')].find((b) => b.textContent?.startsWith(label))
      act(() => button!.click())
      await vi.waitFor(() => expect(print).toHaveBeenCalledTimes(1))
      act(() => resize(700))
      expect(document.querySelector('.print-doc table')?.textContent).toContain('Meta')
      expect(print).toHaveBeenCalledTimes(1)

      act(() => void window.dispatchEvent(new Event('afterprint')))
      expect(document.querySelector('.print-doc')).toBeNull()
      act(() => root.unmount())
      host.remove()
    },
  )
})
