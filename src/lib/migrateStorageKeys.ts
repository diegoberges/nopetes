const OLD_PREFIX = 'run-planification:'
const NEW_PREFIX = 'nopetes:'

/** The app was renamed from run-planification to No Petes, and its storage keys with it.
 * Moves what a returning browser saved under the old names (the plan in progress, the active
 * saved plan, view preferences, cached weather) to the new ones, so nothing is lost. A key
 * already written under the new name wins. Runs once before the first render. */
export function migrateStorageKeys(storage: Storage = localStorage): void {
  try {
    const oldKeys: string[] = []
    for (let i = 0; i < storage.length; i++) {
      const key = storage.key(i)
      if (key?.startsWith(OLD_PREFIX)) oldKeys.push(key)
    }
    for (const key of oldKeys) {
      const value = storage.getItem(key)
      const renamed = NEW_PREFIX + key.slice(OLD_PREFIX.length)
      if (value !== null && storage.getItem(renamed) === null) storage.setItem(renamed, value)
      storage.removeItem(key)
    }
  } catch {
    // Storage unavailable or full: the app starts as on a first visit.
  }
}
