// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest'
import { migrateStorageKeys } from './migrateStorageKeys'

describe('migrateStorageKeys', () => {
  beforeEach(() => localStorage.clear())

  it('moves keys saved under the old name to the new one', () => {
    localStorage.setItem('run-planification:v1', '{"track":null}')
    localStorage.setItem('run-planification:band-view', 'plan')
    migrateStorageKeys()
    expect(localStorage.getItem('nopetes:v1')).toBe('{"track":null}')
    expect(localStorage.getItem('nopetes:band-view')).toBe('plan')
    expect(localStorage.getItem('run-planification:v1')).toBeNull()
  })

  it('keeps a value already saved under the new name', () => {
    localStorage.setItem('run-planification:v1', 'old')
    localStorage.setItem('nopetes:v1', 'new')
    migrateStorageKeys()
    expect(localStorage.getItem('nopetes:v1')).toBe('new')
    expect(localStorage.getItem('run-planification:v1')).toBeNull()
  })

  it('leaves unrelated keys alone', () => {
    localStorage.setItem('other', 'x')
    migrateStorageKeys()
    expect(localStorage.getItem('other')).toBe('x')
  })
})
