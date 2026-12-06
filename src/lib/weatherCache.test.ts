import { describe, expect, it } from 'vitest'
import { ARCHIVE_TTL_MS, FORECAST_TTL_MS, readCached, writeCached } from './weatherCache'

/** A minimal in-memory Storage. */
function memoryStorage(): Storage {
  const map = new Map<string, string>()
  return {
    get length() {
      return map.size
    },
    key: (i) => [...map.keys()][i] ?? null,
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => void map.set(k, v),
    removeItem: (k) => void map.delete(k),
    clear: () => map.clear(),
  }
}

const FORECAST = 'https://api.open-meteo.com/v1/forecast?latitude=40'
const ARCHIVE = 'https://archive-api.open-meteo.com/v1/archive?latitude=40'

describe('weather cache', () => {
  it('returns a forecast within the hour and drops it after', () => {
    const s = memoryStorage()
    writeCached(s, FORECAST, { a: 1 }, 1000)
    expect(readCached(s, FORECAST, 1000 + FORECAST_TTL_MS - 1)).toEqual({ a: 1 })
    expect(readCached(s, FORECAST, 1000 + FORECAST_TTL_MS + 1)).toBeUndefined()
    expect(s).toHaveLength(0)
  })

  it('keeps the archive for a month', () => {
    const s = memoryStorage()
    writeCached(s, ARCHIVE, [1, 2], 0)
    expect(readCached(s, ARCHIVE, ARCHIVE_TTL_MS - 1)).toEqual([1, 2])
  })

  it('keeps only the newest answers', () => {
    const s = memoryStorage()
    for (let i = 0; i < 20; i++) writeCached(s, `${FORECAST}&n=${i}`, i, i)
    expect(s).toHaveLength(16)
    expect(readCached(s, `${FORECAST}&n=0`, 20)).toBeUndefined()
    expect(readCached(s, `${FORECAST}&n=19`, 20)).toBe(19)
  })

  it('works without storage', () => {
    writeCached(undefined, FORECAST, 1)
    expect(readCached(undefined, FORECAST)).toBeUndefined()
  })
})
