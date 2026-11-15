import { createMemoryStore } from './share-store'
import { deleteSync, readSync, syncStatus, writeSync } from './sync-api'
import type { SyncStore } from './sync-store'

/** The real sync API, called the way a browser would, without a network. */
export function serverFetch(store: SyncStore | null, hooks: { beforePut?: () => Promise<void> } = {}): typeof fetch {
  const limits = createMemoryStore()
  return (async (input: string, init?: RequestInit) => {
    const url = new URL(input, 'http://localhost')
    const request = new Request(url, init)
    if (url.pathname === '/api/sync') return syncStatus(store)
    const id = url.pathname.split('/').pop()!
    if (request.method === 'PUT') {
      await hooks.beforePut?.()
      return writeSync(request, id, store, limits)
    }
    if (request.method === 'DELETE') return deleteSync(request, id, store)
    return readSync(request, id, store, limits)
  }) as typeof fetch
}
