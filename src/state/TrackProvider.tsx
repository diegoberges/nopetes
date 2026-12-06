import { useReducer, type ReactNode } from 'react'
import { TrackContext } from './TrackContext'
import { trackReducer } from './trackReducer'
import { loadInitialState, usePersistToLocalStorage } from './useLocalStoragePersistence'

export function TrackProvider({ children }: Readonly<{ children: ReactNode }>) {
  const [state, dispatch] = useReducer(trackReducer, undefined, loadInitialState)

  usePersistToLocalStorage(state)

  return <TrackContext.Provider value={{ state, dispatch }}>{children}</TrackContext.Provider>
}
