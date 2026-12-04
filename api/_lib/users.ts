import type { VercelResponse } from '@vercel/node'
import { getSupabaseAdmin } from './supabase.js'
import { writeSession, type StravaSession } from './session.js'
import { fetchAthlete, type StravaAthlete } from './strava.js'

export interface DbUser {
  id: string
  strava_athlete_id: number
  first_name: string
  last_name: string
  avatar_url: string | null
  preferences: Record<string, unknown>
}

/** Creates or updates a user row from a Strava athlete profile and returns the internal UUID. */
export async function upsertStravaUser(athlete: StravaAthlete): Promise<DbUser> {
  const supabase = getSupabaseAdmin()
  const now = new Date().toISOString()

  const { data, error } = await supabase
    .from('users')
    .upsert(
      {
        strava_athlete_id: athlete.id,
        first_name: athlete.firstName,
        last_name: athlete.lastName,
        avatar_url: athlete.avatarUrl,
        last_login_at: now,
      },
      { onConflict: 'strava_athlete_id' },
    )
    .select('id, strava_athlete_id, first_name, last_name, avatar_url, preferences')
    .single()

  if (error || !data) {
    throw new Error(`Failed to upsert Strava user ${athlete.id}: ${error?.message ?? 'no row returned'}`)
  }

  return data as DbUser
}

/** Resolves the internal Supabase `userId` for an authenticated Strava session.
 * If the cookie was created before `userId` existed, fetches the athlete from Strava,
 * upserts the user in Supabase, and re-seals the session cookie transparently. */
export async function ensureSessionUserId(
  res: VercelResponse,
  session: StravaSession,
): Promise<string> {
  if (session.userId) return session.userId

  const athlete = await fetchAthlete(session.accessToken)
  const user = await upsertStravaUser(athlete)

  await writeSession(res, {
    ...session,
    athleteId: athlete.id,
    userId: user.id,
  })

  return user.id
}
