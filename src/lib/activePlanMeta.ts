import { canonicalUuid } from './ids'

/** Pointer to the plan open in the editor, persisted so a reload can reattach to it. */
export interface StoredActiveMeta {
  id: string
  version: number
  trackId: string
}

/** Returns a clean copy of `value` when it is well-formed active-plan metadata, otherwise null. */
export function sanitizeActiveMeta(value: unknown): StoredActiveMeta | null {
  if (!value || typeof value !== 'object') return null
  const raw = value as Partial<Record<keyof StoredActiveMeta, unknown>>
  const id = canonicalUuid(raw.id)
  const trackId = canonicalUuid(raw.trackId)
  const version = Number(raw.version)
  if (!id || !trackId || typeof raw.version !== 'number' || !Number.isSafeInteger(version) || version < 0)
    return null
  return { id, version, trackId }
}
