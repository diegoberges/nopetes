import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { TrackPoint } from '../types/track'
import { fetchRouteWeather } from './weather'

/** A 1.5 km straight track heading north. */
const points: TrackPoint[] = [0, 500, 1000, 1500].map((distance) => ({
  lat: 40 + distance / 111_320,
  lon: -3,
  ele: 600,
  distance,
}))

/** An Open-Meteo answer for `n` locations, two hours each. */
function openMeteo(n: number, year = '2027', temperature = 10) {
  return Array.from({ length: n }, () => ({
    hourly: {
      time: [`${year}-04-25T08:00`, `${year}-04-25T09:00`],
      temperature_2m: [temperature, temperature + 2],
      relative_humidity_2m: [70, 60],
      wind_speed_10m: [10, 20],
      wind_direction_10m: [0, 90],
    },
  }))
}

let fetchMock: ReturnType<typeof vi.fn>

beforeEach(() => {
  fetchMock = vi.fn()
  vi.stubGlobal('fetch', fetchMock)
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('fetchRouteWeather', () => {
  it('uses the forecast for a race within the horizon, capped at the last forecast day', async () => {
    fetchMock.mockResolvedValue(new Response(JSON.stringify(openMeteo(3))))
    const data = await fetchRouteWeather(points, 1500, '2027-04-25T08:00', '2027-04-12')
    expect(data.source).toBe('forecast')
    expect(data.samples.map((s) => s.distance)).toEqual([0, 1000, 1500])
    expect(data.samples[0].series.temperature).toEqual([10, 12])
    const url = new URL(fetchMock.mock.calls[0][0])
    expect(url.origin + url.pathname).toBe('https://api.open-meteo.com/v1/forecast')
    expect(url.searchParams.get('start_date')).toBe('2027-04-25')
    expect(url.searchParams.get('end_date')).toBe('2027-04-27')
  })

  it('reads the archive for a race long past', async () => {
    fetchMock.mockResolvedValue(new Response(JSON.stringify(openMeteo(3, '2020'))))
    const data = await fetchRouteWeather(points, 1500, '2020-04-25T08:00', '2027-04-12')
    expect(data.source).toBe('archive')
    expect(fetchMock.mock.calls[0][0]).toContain('archive-api.open-meteo.com')
  })

  it('averages previous years for a race beyond the forecast horizon', async () => {
    fetchMock.mockImplementation(async (url: string) => {
      const year = new URL(url).searchParams.get('start_date')!.slice(0, 4)
      return new Response(JSON.stringify(openMeteo(3, year, Number(year) - 2016)))
    })
    const data = await fetchRouteWeather(points, 1500, '2027-12-25T08:00', '2027-04-12')
    expect(data.source).toBe('historical')
    expect(data.years).toEqual([2026, 2025, 2024])
    expect(fetchMock).toHaveBeenCalledTimes(3)
    // Mean of 10, 9 and 8 at the first hour, placed on the race year's calendar.
    expect(data.samples[0].series.temperature[0]).toBe(9)
    expect(data.samples[0].series.time[0]).toBe('2027-04-25T08:00')
  })

  it('explains a rate limit and other failures', async () => {
    fetchMock.mockResolvedValueOnce(new Response('', { status: 429 }))
    await expect(fetchRouteWeather(points, 1500, '2027-04-25T08:00', '2027-04-12')).rejects.toThrow(
      /Open-Meteo ha limitado/,
    )
    fetchMock.mockResolvedValueOnce(new Response('', { status: 500 }))
    await expect(fetchRouteWeather(points, 1500, '2027-04-25T08:00', '2027-04-12')).rejects.toThrow(
      'No se pudo obtener el tiempo (Open-Meteo).',
    )
  })

  it('answers from the browser cache without fetching again', async () => {
    const store = new Map<string, string>()
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => store.set(k, v),
      removeItem: (k: string) => store.delete(k),
      key: (i: number) => [...store.keys()][i] ?? null,
      get length() {
        return store.size
      },
    })
    fetchMock.mockResolvedValue(new Response(JSON.stringify(openMeteo(3))))
    await fetchRouteWeather(points, 1500, '2027-04-25T08:00', '2027-04-12')
    const again = await fetchRouteWeather(points, 1500, '2027-04-25T08:00', '2027-04-12')
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(again.samples).toHaveLength(3)
  })
})
