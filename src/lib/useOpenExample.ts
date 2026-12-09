import { useState } from 'react'
import { useTrackContext } from '../state/TrackContext'
import { EXAMPLE_GPX_URL, examplePlan } from './examplePlan'

export type OpenExampleStatus = 'idle' | 'loading' | 'error'

/** Opens the example as a real, filled-in plan (from the welcome card or the route drawn on the
 * empty map), with the status of the download for the button that asked. */
export function useOpenExample(): { open: () => Promise<void>; status: OpenExampleStatus } {
  const { state, dispatch } = useTrackContext()
  const [status, setStatus] = useState<OpenExampleStatus>('idle')

  async function open() {
    if (status === 'loading') return
    setStatus('loading')
    try {
      const response = await fetch(EXAMPLE_GPX_URL)
      if (!response.ok) throw new Error(String(response.status))
      dispatch({
        type: 'LOAD_SAVED_PLAN',
        planNotes: '',
        ...examplePlan(await response.text(), state.settings),
      })
    } catch {
      setStatus('error')
    }
  }

  return { open, status }
}
