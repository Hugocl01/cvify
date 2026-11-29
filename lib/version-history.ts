import type { ResumeData } from '@/types/resume'
import type { CoverLetterData } from '@/types/cover-letter'

type DocData = ResumeData | CoverLetterData

/**
 * Restore points for each document, taken while the user edits (at most one every few minutes).
 *
 * They live in their own IndexedDB database, `cvify-history`, with the photo included: localStorage's ~5 MB quota
 * used to force the history to drop photos and stop at 10 versions. It is a separate database on purpose — adding a
 * store to the documents' database would mean bumping its version, and an upgrade blocked by another open tab
 * would leave that tab unable to read the documents at all.
 *
 * Where IndexedDB isn't available, the old localStorage history (without photos) is still used. Versions saved by
 * that older history are moved over the first time a document's history is read.
 */

export interface Snapshot {
  at: number
  data: DocData
  /** The photo was stored with this version. Versions from the old localStorage history weren't: restoring one keeps the current photo. */
  photoKept?: boolean
}

/** At most one snapshot per this window, so a long editing session yields useful restore points, not hundreds. */
export const SNAPSHOT_MIN_GAP_MS = 5 * 60 * 1000
export const MAX_SNAPSHOTS = 30
/** The localStorage fallback has far less room: fewer versions, and never the photo. */
export const MAX_FALLBACK_SNAPSHOTS = 10

const DB_NAME = 'cvify-history'
const STORE = 'snapshots'
const LEGACY_PREFIX = 'cvify-history-'

interface StoredRecord {
  docId: string
  snapshots: Snapshot[]
}

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)

/* ------------------------------------------------------------- IndexedDB */

let dbPromise: Promise<IDBDatabase | null> | null = null

function openDb(): Promise<IDBDatabase | null> {
  if (dbPromise) return dbPromise
  dbPromise = new Promise((resolve) => {
    if (typeof indexedDB === 'undefined') return resolve(null)
    try {
      const request = indexedDB.open(DB_NAME, 1)
      request.onupgradeneeded = () => request.result.createObjectStore(STORE, { keyPath: 'docId' })
      request.onsuccess = () => {
        const db = request.result
        // Let a future version of this database upgrade instead of being blocked by this tab.
        db.onversionchange = () => db.close()
        resolve(db)
      }
      request.onerror = () => resolve(null)
      request.onblocked = () => resolve(null)
    } catch {
      resolve(null)
    }
  })
  return dbPromise
}

function idbRequest<T>(run: (store: IDBObjectStore) => IDBRequest<T>, db: IDBDatabase, mode: IDBTransactionMode): Promise<T> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, mode)
    const request = run(tx.objectStore(STORE))
    tx.oncomplete = () => resolve(request.result)
    tx.onerror = () => reject(tx.error)
    tx.onabort = () => reject(tx.error)
  })
}

const idbGet = async (db: IDBDatabase, docId: string) =>
  ((await idbRequest((store) => store.get(docId), db, 'readonly')) as StoredRecord | undefined)?.snapshots
const idbPut = (db: IDBDatabase, docId: string, snapshots: Snapshot[]) =>
  idbRequest((store) => store.put({ docId, snapshots } satisfies StoredRecord), db, 'readwrite')
const idbDelete = (db: IDBDatabase, docId: string) => idbRequest((store) => store.delete(docId), db, 'readwrite')

/* ------------------------------------------------- localStorage (legacy) */

function readLegacy(docId: string): Snapshot[] {
  try {
    const raw = localStorage.getItem(LEGACY_PREFIX + docId)
    if (!raw) return []
    const parsed = JSON.parse(raw) as Snapshot[]
    return Array.isArray(parsed) ? parsed.filter((s) => s && typeof s.at === 'number' && s.data).map(({ at, data }) => ({ at, data })) : []
  } catch {
    return []
  }
}

function writeLegacy(docId: string, snapshots: Snapshot[]) {
  try {
    localStorage.setItem(LEGACY_PREFIX + docId, JSON.stringify(snapshots))
  } catch {
    // Quota exceeded: history is a convenience, never worth surfacing an error for.
  }
}

function removeLegacy(docId: string) {
  try {
    localStorage.removeItem(LEGACY_PREFIX + docId)
  } catch {
    // ignore
  }
}

const withoutPhoto = (data: DocData): DocData => ({ ...data, personalInfo: { ...data.personalInfo, photo: null } }) as DocData

/* ------------------------------------------------------------------ core */

// Reads and writes run one after another, so two saves in a row can't both read the same list and lose a version.
let queue: Promise<unknown> = Promise.resolve()
function serial<T>(task: () => Promise<T>): Promise<T> {
  const result = queue.then(task)
  queue = result.catch(() => {})
  return result
}

/**
 * When each document's newest version was taken, as far as this tab knows. Edits are saved every few hundred
 * milliseconds while typing; this answers "too soon for another version" without reading the history each time.
 */
let lastTakenAt = new Map<string, number>()

/** Every version of a document, oldest first, folding in (once) what the old localStorage history held. */
async function load(db: IDBDatabase, docId: string): Promise<Snapshot[]> {
  const stored = (await idbGet(db, docId)) ?? []
  const legacy = readLegacy(docId)
  let snapshots = stored
  if (legacy.length > 0) {
    const byTime = new Map([...legacy, ...stored].map((snap) => [snap.at, snap]))
    snapshots = [...byTime.values()].sort((a, b) => a.at - b.at).slice(-MAX_SNAPSHOTS)
    await idbPut(db, docId, snapshots)
    removeLegacy(docId)
  }
  const newest = snapshots.at(-1)
  if (newest) lastTakenAt.set(docId, newest.at)
  return snapshots
}

/** A document's versions, oldest first. */
export function readSnapshots(docId: string): Promise<Snapshot[]> {
  return serial(async () => {
    const db = await openDb()
    if (!db) return readLegacy(docId)
    try {
      return await load(db, docId)
    } catch {
      return readLegacy(docId)
    }
  })
}

/**
 * Records `previous` (the state *before* the edit burst that is being saved) as a restore point, if it differs
 * from `next` and enough time has passed since the last one. Resolves to whether a version was stored.
 */
export function maybeSnapshot(docId: string, previous: DocData, next: DocData, now = Date.now()): Promise<boolean> {
  return serial(async () => {
    const known = lastTakenAt.get(docId)
    if (known !== undefined && now - known < SNAPSHOT_MIN_GAP_MS) return false
    if (same(previous, next)) return false

    const db = await openDb()
    if (!db) return legacySnapshot(docId, previous, next, now)
    try {
      const existing = await load(db, docId)
      const last = existing.at(-1)
      if (last && now - last.at < SNAPSHOT_MIN_GAP_MS) return false
      if (last && same(last.data, previous)) return false
      await idbPut(db, docId, [...existing, { at: now, data: previous, photoKept: true }].slice(-MAX_SNAPSHOTS))
      lastTakenAt.set(docId, now)
      return true
    } catch {
      return false // quota or a closed database: history is a convenience, never worth an error
    }
  })
}

/** The old behaviour, for browsers without IndexedDB: no photos (they'd fill the quota), fewer versions. */
function legacySnapshot(docId: string, previous: DocData, next: DocData, now: number): boolean {
  const prev = withoutPhoto(previous)
  if (same(prev, withoutPhoto(next))) return false
  const existing = readLegacy(docId)
  const last = existing.at(-1)
  if (last && now - last.at < SNAPSHOT_MIN_GAP_MS) return false
  if (last && same(last.data, prev)) return false
  writeLegacy(docId, [...existing, { at: now, data: prev }].slice(-MAX_FALLBACK_SNAPSHOTS))
  lastTakenAt.set(docId, now)
  return true
}

/** Forgets a document's history (it was deleted). */
export function clearSnapshots(docId: string): Promise<void> {
  return serial(async () => {
    lastTakenAt.delete(docId)
    removeLegacy(docId)
    const db = await openDb()
    if (!db) return
    try {
      await idbDelete(db, docId)
    } catch {
      // ignore
    }
  })
}

/** The data to restore from a version: its own photo when it was kept, otherwise the one the document has now. */
export function withPhotoFrom(snapshot: Snapshot, current: DocData): DocData {
  if (snapshot.photoKept) return snapshot.data
  return { ...snapshot.data, personalInfo: { ...snapshot.data.personalInfo, photo: current.personalInfo.photo } } as DocData
}

/** Test hook: forget the connection, the queue and what was cached. */
export function __resetVersionHistoryForTests() {
  dbPromise = null
  queue = Promise.resolve()
  lastTakenAt = new Map()
}
