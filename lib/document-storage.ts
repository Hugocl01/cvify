import { normalizeDocument } from '@/lib/document-normalize'
import type { CvifyDocument } from '@/types/document'

/**
 * Where the user's documents live. IndexedDB is the primary store: it holds far more than
 * localStorage's ~5 MB (a few embedded photos used to fill that), and writes one record per
 * document so saving one edit doesn't rewrite every CV. If IndexedDB isn't available (some
 * private-browsing modes) everything falls back to the old localStorage array.
 *
 * Existing users' localStorage data is migrated on first load.
 */

const DB_NAME = 'cvify'
const STORE = 'documents'
const LEGACY_KEY = 'cvify-documents'

interface StoredRecord {
  id: string
  /** Position in the user's list, so the order they see survives a reload. */
  order: number
  doc: CvifyDocument
}

// ---- IndexedDB plumbing ----

let dbPromise: Promise<IDBDatabase | null> | null = null

function openDb(): Promise<IDBDatabase | null> {
  if (dbPromise) return dbPromise
  dbPromise = new Promise((resolve) => {
    if (typeof indexedDB === 'undefined') return resolve(null)
    try {
      const request = indexedDB.open(DB_NAME, 1)
      request.onupgradeneeded = () => request.result.createObjectStore(STORE, { keyPath: 'id' })
      request.onsuccess = () => resolve(request.result)
      request.onerror = () => resolve(null)
      request.onblocked = () => resolve(null)
    } catch {
      resolve(null)
    }
  })
  return dbPromise
}

const done = (tx: IDBTransaction) =>
  new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error)
    tx.onabort = () => reject(tx.error)
  })

async function idbReadAll(db: IDBDatabase): Promise<CvifyDocument[]> {
  const records = await new Promise<StoredRecord[]>((resolve, reject) => {
    const request = db.transaction(STORE).objectStore(STORE).getAll()
    request.onsuccess = () => resolve(request.result as StoredRecord[])
    request.onerror = () => reject(request.error)
  })
  const docs: CvifyDocument[] = []
  for (const record of records.sort((a, b) => a.order - b.order)) {
    try {
      const doc = normalizeDocument(record.doc)
      if (doc) docs.push(doc)
    } catch (e) {
      console.error('Skipping one unreadable document:', e)
    }
  }
  return docs
}

// What was last written, by reference: documents are immutable in the store, so an unchanged
// reference means an unchanged document and only the edited one is rewritten.
let written = new Map<string, { doc: CvifyDocument; order: number }>()

async function idbWrite(db: IDBDatabase, docs: CvifyDocument[]): Promise<void> {
  const tx = db.transaction(STORE, 'readwrite')
  const store = tx.objectStore(STORE)
  const next = new Map<string, { doc: CvifyDocument; order: number }>()

  docs.forEach((doc, order) => {
    next.set(doc.id, { doc, order })
    const previous = written.get(doc.id)
    if (!previous || previous.doc !== doc || previous.order !== order) {
      store.put({ id: doc.id, order, doc } satisfies StoredRecord)
    }
  })
  for (const id of written.keys()) if (!next.has(id)) store.delete(id)

  await done(tx)
  written = next
}

// ---- localStorage fallback / legacy ----

function parseLegacy(raw: string | null): CvifyDocument[] {
  if (!raw) return []
  try {
    const parsed = JSON.parse(raw) as unknown[]
    if (!Array.isArray(parsed)) return []
    const docs: CvifyDocument[] = []
    for (const item of parsed) {
      try {
        const doc = normalizeDocument(item)
        if (doc) docs.push(doc)
      } catch (e) {
        console.error('Skipping one unreadable document:', e)
      }
    }
    return docs
  } catch (e) {
    console.error('Failed to parse saved documents:', e)
    return []
  }
}

// ---- public API ----

/** Loads every saved document, migrating from localStorage the first time. Returns [] when there is nothing yet. */
export async function loadDocuments(): Promise<CvifyDocument[]> {
  const db = await openDb()
  const legacy = parseLegacy(safeGet(LEGACY_KEY))

  if (!db) return legacy

  const stored = await idbReadAll(db)
  if (stored.length > 0) {
    written = new Map(stored.map((doc, order) => [doc.id, { doc, order }]))
    return stored
  }

  if (legacy.length > 0) {
    // First run after the switch: copy over, verify, and only then drop the old copy.
    await idbWrite(db, legacy)
    const check = await idbReadAll(db)
    if (check.length === legacy.length) safeRemove(LEGACY_KEY)
    return legacy
  }
  return []
}

let queue: Promise<void> = Promise.resolve()

/** Persists the full list. Writes are serialised, so a slow one can't overwrite a newer one. Rejects on failure (e.g. quota). */
export function saveDocuments(docs: CvifyDocument[]): Promise<void> {
  const run = async () => {
    const db = await openDb()
    if (db) return idbWrite(db, docs)
    localStorage.setItem(LEGACY_KEY, JSON.stringify(docs))
  }
  const result = queue.then(run)
  queue = result.catch(() => {})
  return result
}

function safeGet(key: string): string | null {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

function safeRemove(key: string) {
  try {
    localStorage.removeItem(key)
  } catch {
    // ignore
  }
}

// ---- last-gasp snapshot ----
//
// An IndexedDB write started while the page is being torn down (reload, closing the tab) can be cut off.
// localStorage is synchronous, so on pagehide the active document is also written there as a one-document
// "pending" snapshot; the next load folds it back in and clears it. Best effort: a huge photo may not fit.

const PENDING_KEY = 'cvify-pending-document'

export function savePendingDocument(doc: CvifyDocument): void {
  try {
    localStorage.setItem(PENDING_KEY, JSON.stringify(doc))
  } catch {
    // Quota exceeded: the debounced IndexedDB write is still the main path.
  }
}

export function clearPendingDocument(): void {
  safeRemove(PENDING_KEY)
}

/** Returns (and clears) the snapshot left by a previous page that was torn down mid-save. */
export function takePendingDocument(): CvifyDocument | null {
  const raw = safeGet(PENDING_KEY)
  if (!raw) return null
  safeRemove(PENDING_KEY)
  try {
    return normalizeDocument(JSON.parse(raw))
  } catch {
    return null
  }
}

/** Test hook: forget the cached connection and write bookkeeping. */
export function __resetDocumentStorageForTests() {
  dbPromise = null
  written = new Map()
  queue = Promise.resolve()
}
