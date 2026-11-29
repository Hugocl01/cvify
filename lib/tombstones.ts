/**
 * Which documents this browser has deleted ("tombstones"), so that another open tab that still holds one doesn't
 * write it back when the tabs reconcile (see the tab sync in hooks/use-document-store.ts).
 */

const TOMBSTONES_KEY = 'cvify-sync-deleted'

/**
 * Keys left behind by features that no longer exist: multi-device sync (whose code was a secret worth not keeping
 * around) and short links. Removed on load by `forgetRetiredFeatureData`.
 */
const RETIRED_KEYS = ['cvify-sync-code', 'cvify-sync-last', 'cvify-sync-deleted-applications', 'cvify-short-links']

function read(key: string): string | null {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

function write(key: string, value: string) {
  try {
    localStorage.setItem(key, value)
  } catch {
    // Storage blocked or full: a deletion may then reappear from another tab, nothing worse.
  }
}

/** Document id → when it was deleted. */
export function readTombstones(): Record<string, number> {
  try {
    const parsed = JSON.parse(read(TOMBSTONES_KEY) ?? '{}') as unknown
    if (!parsed || typeof parsed !== 'object') return {}
    return Object.fromEntries(Object.entries(parsed).filter(([, at]) => typeof at === 'number' && Number.isFinite(at)))
  } catch {
    return {}
  }
}

export const writeTombstones = (tombstones: Record<string, number>) => write(TOMBSTONES_KEY, JSON.stringify(tombstones))
export const addTombstone = (id: string, at: number = Date.now()) => writeTombstones({ ...readTombstones(), [id]: at })

/** Clears what the retired sync and short-link features stored in this browser. Safe to call on every load. */
export function forgetRetiredFeatureData() {
  for (const key of RETIRED_KEYS) {
    try {
      localStorage.removeItem(key)
    } catch {
      // Storage blocked: nothing to clear either.
    }
  }
}
