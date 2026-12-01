/** Open-Meteo answers kept in the browser, so reloading the page or changing the plan doesn't
 * ask again: the free API has a daily limit per address. A forecast is kept for an hour (it
 * changes), the archive for a month (it doesn't). The oldest entries go first past a cap. */

const PREFIX = 'run-planification:weather:'
const MAX_ENTRIES = 16
export const FORECAST_TTL_MS = 60 * 60 * 1000
export const ARCHIVE_TTL_MS = 30 * 24 * 60 * 60 * 1000

interface Entry {
  at: number
  json: unknown
}

export function ttlFor(url: string): number {
  return url.includes('archive-api.') ? ARCHIVE_TTL_MS : FORECAST_TTL_MS
}

export function readCached(storage: Storage | undefined, url: string, now = Date.now()): unknown | undefined {
  if (!storage) return undefined
  try {
    const raw = storage.getItem(PREFIX + url)
    if (!raw) return undefined
    const entry = JSON.parse(raw) as Entry
    if (now - entry.at > ttlFor(url)) {
      storage.removeItem(PREFIX + url)
      return undefined
    }
    return entry.json
  } catch {
    return undefined
  }
}

export function writeCached(
  storage: Storage | undefined,
  url: string,
  json: unknown,
  now = Date.now(),
): void {
  if (!storage) return
  const entry = JSON.stringify({ at: now, json } satisfies Entry)
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      prune(storage, MAX_ENTRIES - 1)
      storage.setItem(PREFIX + url, entry)
      return
    } catch {
      // Full: drop everything we cached and try once more; failing that, just don't cache.
      prune(storage, 0)
    }
  }
}

/** Keeps at most `keep` cached answers, dropping the oldest. */
function prune(storage: Storage, keep: number): void {
  const entries: { key: string; at: number }[] = []
  for (let i = 0; i < storage.length; i++) {
    const key = storage.key(i)
    if (!key?.startsWith(PREFIX)) continue
    try {
      entries.push({ key, at: (JSON.parse(storage.getItem(key) ?? '{}') as Entry).at ?? 0 })
    } catch {
      entries.push({ key, at: 0 })
    }
  }
  entries.sort((a, b) => b.at - a.at)
  for (const e of entries.slice(keep)) storage.removeItem(e.key)
}
