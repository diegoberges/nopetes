import { afterEach, describe, expect, it, vi } from 'vitest'
import { PlanApiError, deletePlan, duplicatePlan, fetchPlanById, planUrl, updatePlan } from './plansApi'

const ID = '3f2b8c1e-9a4d-4e2f-8b6a-1c2d3e4f5a6b'

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('planUrl', () => {
  it('builds single-plan URLs from a UUID', () => {
    expect(planUrl(ID)).toBe(`/api/plans/${ID}`)
    expect(planUrl(ID.toUpperCase(), '/duplicate')).toBe(`/api/plans/${ID}/duplicate`)
  })

  it('throws a 400 PlanApiError for ids that are not UUIDs', () => {
    for (const id of ['', '..', '../strava/me', `${ID}?x=1`]) {
      expect(() => planUrl(id)).toThrow(PlanApiError)
    }
    try {
      planUrl('nope')
    } catch (err) {
      expect((err as PlanApiError).status).toBe(400)
      expect((err as PlanApiError).code).toBe('invalid_plan_id')
    }
  })
})

describe('single-plan requests', () => {
  it('never call fetch with an invalid id', async () => {
    const fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)
    await expect(fetchPlanById('../me')).rejects.toBeInstanceOf(PlanApiError)
    await expect(updatePlan('../me', {})).rejects.toBeInstanceOf(PlanApiError)
    await expect(deletePlan('../me')).rejects.toBeInstanceOf(PlanApiError)
    await expect(duplicatePlan('../me')).rejects.toBeInstanceOf(PlanApiError)
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('requests the validated URL for a UUID', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(new Response(JSON.stringify({ plan: { id: ID } }), { status: 200 }))
    vi.stubGlobal('fetch', fetchMock)
    await expect(fetchPlanById(ID)).resolves.toEqual({ id: ID })
    expect(fetchMock).toHaveBeenCalledWith(`/api/plans/${ID}`)
  })
})
