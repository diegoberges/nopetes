import { createContext, useContext } from 'react'
import type { WeatherData } from '../lib/weather'

export type WeatherStatus = 'idle' | 'loading' | 'ready' | 'error'

export interface WeatherContextValue {
  status: WeatherStatus
  data: WeatherData | null
  error: string | null
}

export const WeatherContext = createContext<WeatherContextValue>({ status: 'idle', data: null, error: null })

export function useWeather(): WeatherContextValue {
  return useContext(WeatherContext)
}
