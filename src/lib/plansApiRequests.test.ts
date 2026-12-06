import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { AppSettings } from '../types/track'
import {
  PlanApiError,
  PlanConflictError,
  createPlan,
  deletePlan,
  duplicatePlan,
  fetchPlans,
  updatePlan,
  type CreatePlanInput,
} from './plansApi'

const ID = '3f2b8c1e-9a4d-4e2f-8b6a-1c2d3e4f5a6b'
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status })

let fetchMock: ReturnType<typeof vi.fn>

beforeEach(() => {
  fetchMock = vi.fn()
  vi.stubGlobal('fetch', fetchMock)
})

afterEach(() => {
  vi.unstubAllGlobals()
})

const body = () => JSON.parse(fetchMock.mock.calls[0][1].body)

describe('plans API client', () => {
  it('lists plans, filtered by archive state', async () => {
    fetchMock.mockImplementation(async () => json({ plans: [{ id: ID }] }))
    expect(await fetchPlans()).toEqual([{ id: ID }])
    expect(fetchMock).toHaveBeenCalledWith('/api/plans?archived=all')
    await fetchPlans('true')
    expect(fetchMock).toHaveBeenLastCalledWith('/api/plans?archived=true')
  })

  it('creates a plan with compact, rounded points and the plan settings', async () => {
    fetchMock.mockResolvedValue(json({ plan: { id: ID } }))
    const settings = {
      globalPaceSecPerKm: 300,
      terrainAdjust: true,
      raceDate: '2027-04-25',
      raceTime: '08:30',
      mapStyle: 'road',
      mapLayers: {},
      nutrition: {},
    } as unknown as AppSettings
    const input: CreatePlanInput = {
      name: 'Plan',
      notes: '',
      trackSource: 'gpx',
      totalDistanceMeters: 100,
      totalElevationGainMeters: 0,
      points: [{ lat: 40.12345678, lon: -3.98765432, ele: 600.06, distance: 99.96 }],
      settings,
      zones: [],
      markers: [],
    }
    expect(await createPlan(input)).toEqual({ id: ID })
    expect(fetchMock.mock.calls[0][0]).toBe('/api/plans')
    expect(body()).toMatchObject({
      name: 'Plan',
      stravaRouteId: null,
      globalPaceSecPerKm: 300,
      raceDate: '2027-04-25',
      raceTime: '08:30',
      points: [[40.123457, -3.987654, 600.1, 100]],
    })
  })

  it('patches, deletes and duplicates by id', async () => {
    fetchMock.mockResolvedValue(json({ plan: { id: ID, version: 2 } }))
    expect(await updatePlan(ID, { name: 'x', expectedVersion: 1 })).toEqual({ id: ID, version: 2 })
    expect(fetchMock.mock.calls[0][1].method).toBe('PATCH')
    expect(body()).toEqual({ name: 'x', expectedVersion: 1 })

    fetchMock.mockResolvedValueOnce(new Response(null, { status: 204 }))
    await deletePlan(ID)
    expect(fetchMock).toHaveBeenLastCalledWith(`/api/plans/${ID}`, { method: 'DELETE' })

    fetchMock.mockResolvedValueOnce(json({ plan: { id: 'copy' } }))
    expect(await duplicatePlan(ID, 'Copia')).toEqual({ id: 'copy' })
    expect(fetchMock.mock.lastCall?.[0]).toBe(`/api/plans/${ID}/duplicate`)
    expect(JSON.parse(fetchMock.mock.lastCall?.[1].body)).toEqual({ name: 'Copia' })

    fetchMock.mockResolvedValueOnce(json({ plan: { id: 'copy2' } }))
    await duplicatePlan(ID)
    expect(JSON.parse(fetchMock.mock.lastCall?.[1].body)).toEqual({})
  })

  it('turns a 409 into a PlanConflictError carrying the current version', async () => {
    fetchMock.mockResolvedValue(json({ error: 'version_conflict', currentVersion: 7 }, 409))
    const err = await updatePlan(ID, { name: 'x' }).catch((e: unknown) => e)
    expect(err).toBeInstanceOf(PlanConflictError)
    expect((err as PlanConflictError).currentVersion).toBe(7)
  })

  it('turns other errors into a PlanApiError, with or without a JSON body', async () => {
    fetchMock.mockResolvedValueOnce(json({ error: 'plan_not_found' }, 404))
    const notFound = await fetchPlans().catch((e: unknown) => e)
    expect(notFound).toBeInstanceOf(PlanApiError)
    expect(notFound).toMatchObject({ status: 404, code: 'plan_not_found' })

    fetchMock.mockResolvedValueOnce(new Response('<html>', { status: 502 }))
    await expect(deletePlan(ID)).rejects.toMatchObject({ status: 502, code: 'request_failed' })
  })
})
