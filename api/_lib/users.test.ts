import type { VercelResponse } from '@vercel/node'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  single: vi.fn(),
  upsert: vi.fn(),
  fetchAthlete: vi.fn(),
  writeSession: vi.fn(),
}))
vi.mock('./supabase.js', () => ({
  getSupabaseAdmin: () => ({
    from: () => ({
      upsert: (...args: unknown[]) => (mocks.upsert(...args), { select: () => ({ single: mocks.single }) }),
    }),
  }),
}))
vi.mock('./strava.js', () => ({ fetchAthlete: mocks.fetchAthlete }))
vi.mock('./session.js', () => ({ writeSession: mocks.writeSession }))

import { ensureSessionUserId, upsertStravaUser } from './users.js'

const athlete = { id: 42, firstName: 'Ana', lastName: 'R', avatarUrl: null }
const dbUser = {
  id: 'uuid-1',
  strava_athlete_id: 42,
  first_name: 'Ana',
  last_name: 'R',
  avatar_url: null,
  preferences: {},
}
const res = {} as VercelResponse

beforeEach(() => {
  vi.resetAllMocks()
})

describe('upsertStravaUser', () => {
  it('upserts by Strava athlete id and returns the row', async () => {
    mocks.single.mockResolvedValue({ data: dbUser, error: null })
    expect(await upsertStravaUser(athlete)).toBe(dbUser)
    const [row, options] = mocks.upsert.mock.calls[0]
    expect(row).toMatchObject({ strava_athlete_id: 42, first_name: 'Ana', last_name: 'R', avatar_url: null })
    expect(options).toEqual({ onConflict: 'strava_athlete_id' })
  })

  it('throws when the database answers with an error or no row', async () => {
    mocks.single.mockResolvedValue({ data: null, error: { message: 'denied' } })
    await expect(upsertStravaUser(athlete)).rejects.toThrow('Failed to upsert Strava user 42: denied')
    mocks.single.mockResolvedValue({ data: null, error: null })
    await expect(upsertStravaUser(athlete)).rejects.toThrow('no row returned')
  })
})

describe('ensureSessionUserId', () => {
  it('returns the id already in the session', async () => {
    const session = { userId: 'known', athleteId: 1, accessToken: 'a', refreshToken: 'r', expiresAt: 0 }
    expect(await ensureSessionUserId(res, session)).toBe('known')
    expect(mocks.fetchAthlete).not.toHaveBeenCalled()
  })

  it('resolves a legacy session through Strava and re-seals it with the user id', async () => {
    mocks.fetchAthlete.mockResolvedValue(athlete)
    mocks.single.mockResolvedValue({ data: dbUser, error: null })
    const session = { athleteId: 0, accessToken: 'a', refreshToken: 'r', expiresAt: 0 }
    expect(await ensureSessionUserId(res, session)).toBe('uuid-1')
    expect(mocks.fetchAthlete).toHaveBeenCalledWith('a')
    expect(mocks.writeSession).toHaveBeenCalledWith(res, { ...session, athleteId: 42, userId: 'uuid-1' })
  })
})
