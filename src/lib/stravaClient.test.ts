import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { disconnectStrava, fetchStravaAthlete, fetchStravaRoutes, importStravaRouteAsTrack } from './strava'
import type { StravaRouteSummary } from './strava'

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status })

let fetchMock: ReturnType<typeof vi.fn>

beforeEach(() => {
  fetchMock = vi.fn()
  vi.stubGlobal('fetch', fetchMock)
})

afterEach(() => {
  vi.unstubAllGlobals()
})

const route = { id: '123', name: 'Ruta' } as StravaRouteSummary

describe('Strava client', () => {
  it('reads the athlete and routes, with null when not connected', async () => {
    fetchMock.mockResolvedValueOnce(json({ id: 1 }))
    expect(await fetchStravaAthlete()).toEqual({ id: 1 })
    expect(fetchMock).toHaveBeenCalledWith('/api/strava/me', { credentials: 'include' })

    fetchMock.mockResolvedValueOnce(new Response('', { status: 401 }))
    expect(await fetchStravaRoutes()).toBeNull()
  })

  it('throws a readable error when the proxy fails', async () => {
    fetchMock.mockResolvedValueOnce(new Response('', { status: 500 }))
    await expect(fetchStravaRoutes()).rejects.toThrow('No se pudieron cargar tus rutas de Strava.')
  })

  it('imports a route as a track from its streams', async () => {
    fetchMock.mockResolvedValueOnce(
      json({
        latlng: {
          data: [
            [0, 0],
            [0.001, 0],
          ],
        },
        altitude: { data: [10, 12] },
      }),
    )
    const track = await importStravaRouteAsTrack(route)
    expect(fetchMock.mock.calls[0][0]).toBe('/api/strava/routes/123/streams')
    expect(track).toMatchObject({ name: 'Ruta', source: 'strava', sourceRouteId: '123' })
    expect(track.points).toHaveLength(2)
  })

  it('asks to reconnect when the session expired while importing', async () => {
    fetchMock.mockResolvedValueOnce(new Response('', { status: 401 }))
    await expect(importStravaRouteAsTrack(route)).rejects.toThrow(/Vuelve a conectar/)
  })

  it('logs out through the proxy', async () => {
    fetchMock.mockResolvedValueOnce(new Response(null, { status: 204 }))
    await disconnectStrava()
    expect(fetchMock).toHaveBeenCalledWith('/api/strava/logout', { method: 'POST', credentials: 'include' })
  })
})
