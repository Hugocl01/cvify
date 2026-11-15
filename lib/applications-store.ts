import { normalizeApplications } from '@/lib/applications'
import { addApplicationTombstone } from '@/lib/sync-storage'
import type { JobApplication } from '@/types/application'

const KEY = 'cvify-applications'

// A tiny external store over localStorage: every component that shows applications reads the
// same list and re-renders when any of them changes it (or another tab does).
let cache: JobApplication[] | null = null
const listeners = new Set<() => void>()

function read(): JobApplication[] {
  try {
    const raw = localStorage.getItem(KEY)
    return raw ? normalizeApplications(JSON.parse(raw)) : []
  } catch {
    return []
  }
}

function commit(next: JobApplication[]) {
  cache = next
  try {
    localStorage.setItem(KEY, JSON.stringify(next))
  } catch {
    // Quota/blocked storage: keep working in memory for this session.
  }
  listeners.forEach((notify) => notify())
}

export function getApplications(): JobApplication[] {
  if (cache === null) cache = read()
  return cache
}

export function subscribeApplications(notify: () => void) {
  listeners.add(notify)
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) {
      cache = null
      notify()
    }
  }
  window.addEventListener('storage', onStorage)
  return () => {
    listeners.delete(notify)
    window.removeEventListener('storage', onStorage)
  }
}

export const applicationActions = {
  add(input: Omit<JobApplication, 'id' | 'updatedAt'>) {
    commit([{ ...input, id: crypto.randomUUID(), updatedAt: Date.now() }, ...getApplications()])
  },
  update(id: string, patch: Partial<Omit<JobApplication, 'id'>>) {
    commit(getApplications().map((a) => (a.id === id ? { ...a, ...patch, updatedAt: Date.now() } : a)))
  },
  remove(id: string) {
    addApplicationTombstone(id) // remembered so that syncing doesn't bring it back from another device
    commit(getApplications().filter((a) => a.id !== id))
  },
  /** Replaces the whole list (what a sync round produced). */
  replace(next: JobApplication[]) {
    commit(next)
  },
  /** Adds applications from a backup, skipping ids already present. Returns how many were added. */
  merge(incoming: JobApplication[]) {
    const known = new Set(getApplications().map((a) => a.id))
    const fresh = incoming.filter((a) => !known.has(a.id))
    if (fresh.length > 0) commit([...fresh, ...getApplications()])
    return fresh.length
  },
}
