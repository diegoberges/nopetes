import { createContext, useContext } from 'react'
import type { WeatherData } from '../lib/weather'

export interface WeatherContextValue {
  status: 'idle' | 'loading' | 'ready' | 'error'
  data: WeatherData | null
  error: string | null
}

export const WeatherContext = createContext<WeatherContextValue>({ status: 'idle', data: null, error: null })

export function useWeather(): WeatherContextValue {
  return useContext(WeatherContext)
}
