/**
 * Automatic backup to a file the user picks once, via the File System Access API
 * (Chromium browsers). The file handle is kept in IndexedDB so the choice survives reloads.
 * Browsers re-ask for write permission on a new session — that needs a click, so callers
 * treat "needs permission" as its own state rather than an error.
 */

type PermissionState = 'granted' | 'denied' | 'prompt'

interface WritableHandle {
  name: string
  queryPermission(opts: { mode: 'readwrite' }): Promise<PermissionState>
  requestPermission(opts: { mode: 'readwrite' }): Promise<PermissionState>
  createWritable(): Promise<{ write(data: string): Promise<void>; close(): Promise<void> }>
}

const DB_NAME = 'cvify-backup'
const STORE = 'handles'
const KEY = 'file'

export function isBackupFileSupported(): boolean {
  return typeof window !== 'undefined' && 'showSaveFilePicker' in window
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1)
    req.onupgradeneeded = () => req.result.createObjectStore(STORE)
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

async function dbGet<T>(): Promise<T | undefined> {
  const db = await openDb()
  return new Promise((resolve, reject) => {
    const req = db.transaction(STORE).objectStore(STORE).get(KEY)
    req.onsuccess = () => resolve(req.result as T | undefined)
    req.onerror = () => reject(req.error)
  })
}

async function dbSet(value: unknown | null): Promise<void> {
  const db = await openDb()
  return new Promise((resolve, reject) => {
    const store = db.transaction(STORE, 'readwrite').objectStore(STORE)
    const req = value === null ? store.delete(KEY) : store.put(value, KEY)
    req.onsuccess = () => resolve()
    req.onerror = () => reject(req.error)
  })
}

export type BackupFileState =
  | { status: 'unsupported' }
  | { status: 'off' }
  | { status: 'needs-permission'; fileName: string }
  | { status: 'active'; fileName: string }

export async function readBackupFileState(): Promise<BackupFileState> {
  if (!isBackupFileSupported()) return { status: 'unsupported' }
  try {
    const handle = await dbGet<WritableHandle>()
    if (!handle) return { status: 'off' }
    const permission = await handle.queryPermission({ mode: 'readwrite' })
    return permission === 'granted'
      ? { status: 'active', fileName: handle.name }
      : { status: 'needs-permission', fileName: handle.name }
  } catch {
    return { status: 'off' }
  }
}

/** Opens the "save as" picker; must be called from a click. Returns the chosen file name, or null if cancelled. */
export async function chooseBackupFile(suggestedName: string): Promise<string | null> {
  try {
    const picker = (window as unknown as { showSaveFilePicker: (o: unknown) => Promise<WritableHandle> }).showSaveFilePicker
    const handle = await picker({
      suggestedName,
      types: [{ description: 'CVify backup', accept: { 'application/json': ['.json'] } }],
    })
    await dbSet(handle)
    return handle.name
  } catch {
    return null // AbortError when the user closes the picker
  }
}

/** Re-asks for write permission on the saved file; must be called from a click. */
export async function resumeBackupFile(): Promise<boolean> {
  try {
    const handle = await dbGet<WritableHandle>()
    if (!handle) return false
    return (await handle.requestPermission({ mode: 'readwrite' })) === 'granted'
  } catch {
    return false
  }
}

export async function disableBackupFile(): Promise<void> {
  try {
    await dbSet(null)
  } catch {
    // ignore
  }
}

/** Overwrites the chosen file. Returns false if there is no file or permission isn't granted right now. */
export async function writeBackupFile(contents: string): Promise<boolean> {
  try {
    const handle = await dbGet<WritableHandle>()
    if (!handle || (await handle.queryPermission({ mode: 'readwrite' })) !== 'granted') return false
    const writable = await handle.createWritable()
    await writable.write(contents)
    await writable.close()
    return true
  } catch {
    return false
  }
}
