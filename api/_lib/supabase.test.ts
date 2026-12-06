import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const createClient = vi.hoisted(() => vi.fn(() => ({ client: true })))
vi.mock('@supabase/supabase-js', () => ({ createClient }))

beforeEach(() => {
  vi.resetModules()
  createClient.mockClear()
})

afterEach(() => {
  vi.unstubAllEnvs()
})

describe('supabase admin client', () => {
  it('is unconfigured and refuses to build without both env vars', async () => {
    vi.stubEnv('SUPABASE_URL', 'https://db.example')
    vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY', '')
    const { getSupabaseAdmin, isSupabaseConfigured } = await import('./supabase.js')
    expect(isSupabaseConfigured()).toBe(false)
    expect(() => getSupabaseAdmin()).toThrow(/SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY/)
  })

  it('builds a stateless client once and reuses it', async () => {
    vi.stubEnv('SUPABASE_URL', 'https://db.example')
    vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY', 'key')
    const { getSupabaseAdmin, isSupabaseConfigured } = await import('./supabase.js')
    expect(isSupabaseConfigured()).toBe(true)
    const client = getSupabaseAdmin()
    expect(getSupabaseAdmin()).toBe(client)
    expect(createClient).toHaveBeenCalledTimes(1)
    expect(createClient).toHaveBeenCalledWith('https://db.example', 'key', {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    })
  })
})
