/** What this browser remembers about sync: the code it syncs with, when it last did, and which documents were deleted. */

const SECRET_KEY = 'cvify-sync-code'
const LAST_SYNC_KEY = 'cvify-sync-last'
const TOMBSTONES_KEY = 'cvify-sync-deleted'
const APP_TOMBSTONES_KEY = 'cvify-sync-deleted-applications'

function read(key: string): string | null {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

function write(key: string, value: string | null) {
  try {
    if (value === null) localStorage.removeItem(key)
    else localStorage.setItem(key, value)
  } catch {
    // Storage blocked or full: sync just won't survive a reload.
  }
}

export const readSyncCode = () => read(SECRET_KEY)
export const writeSyncCode = (code: string | null) => write(SECRET_KEY, code)

export function readLastSync(): number | null {
  const value = Number(read(LAST_SYNC_KEY))
  return Number.isFinite(value) && value > 0 ? value : null
}
export const writeLastSync = (at: number | null) => write(LAST_SYNC_KEY, at === null ? null : String(at))

function readMap(key: string): Record<string, number> {
  try {
    const parsed = JSON.parse(read(key) ?? '{}') as unknown
    if (!parsed || typeof parsed !== 'object') return {}
    return Object.fromEntries(Object.entries(parsed).filter(([, at]) => typeof at === 'number' && Number.isFinite(at)))
  } catch {
    return {}
  }
}

/** Document id → when it was deleted. Kept even while sync is off, so turning it on later doesn't resurrect old deletions. */
export const readTombstones = () => readMap(TOMBSTONES_KEY)
export const writeTombstones = (tombstones: Record<string, number>) => write(TOMBSTONES_KEY, JSON.stringify(tombstones))
export const addTombstone = (id: string, at: number = Date.now()) => writeTombstones({ ...readTombstones(), [id]: at })

/** The same for job applications. */
export const readApplicationTombstones = () => readMap(APP_TOMBSTONES_KEY)
export const writeApplicationTombstones = (tombstones: Record<string, number>) => write(APP_TOMBSTONES_KEY, JSON.stringify(tombstones))
export const addApplicationTombstone = (id: string, at: number = Date.now()) => writeApplicationTombstones({ ...readApplicationTombstones(), [id]: at })
