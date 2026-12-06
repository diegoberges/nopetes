const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const UUID_GROUPS = [8, 4, 4, 4, 12]

/** True when `value` is a canonical UUID string (the format of plan and track ids). */
export function isUuid(value: unknown): value is string {
  return typeof value === 'string' && UUID_RE.test(value)
}

/**
 * Returns the lowercase canonical form of a UUID, or null when `value` is not one. The result is
 * rebuilt digit by digit from parsed numbers, so it never carries the original (untrusted) string.
 */
export function canonicalUuid(value: unknown): string | null {
  if (!isUuid(value)) return null
  const digits = Array.from(value.replaceAll('-', ''), (char) => Number.parseInt(char, 16).toString(16))
  let offset = 0
  return UUID_GROUPS.map((length) => {
    const group = digits.slice(offset, offset + length).join('')
    offset += length
    return group
  }).join('-')
}
