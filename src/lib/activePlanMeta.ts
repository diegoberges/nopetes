import { isUuid } from './ids'

/** Pointer to the plan open in the editor, persisted so a reload can reattach to it. */
export interface StoredActiveMeta {
  id: string
  version: number
  trackId: string
}

/** Returns a clean copy of `value` when it is well-formed active-plan metadata, otherwise null. */
export function sanitizeActiveMeta(value: unknown): StoredActiveMeta | null {
  if (!value || typeof value !== 'object') return null
  const { id, version, trackId } = value as Partial<Record<keyof StoredActiveMeta, unknown>>
  if (!isUuid(id) || !isUuid(trackId)) return null
  if (typeof version !== 'number' || !Number.isSafeInteger(version) || version < 0) return null
  return { id: id.toLowerCase(), version, trackId: trackId.toLowerCase() }
}
