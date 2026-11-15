import { memoryStoreAllowed, restCommand, restCredentials } from './share-store'

/**
 * Where each sync group's one encrypted blob lives. Like the short links, the server only ever holds
 * ciphertext (see lib/sync-crypto.ts); what it adds is a revision number, so two devices that upload at the
 * same moment can't silently overwrite each other.
 */

export interface SyncRecord {
  ct: string
  iv: string
  /** Counts the successful writes; a write must name the revision it was based on. */
  rev: number
  /** SHA-256 (hex) of the write token: the server can verify a writer without being able to impersonate one. */
  writeHash: string
  updatedAt: number
}

export interface SyncStore {
  get(id: string): Promise<SyncRecord | null>
  /** Stores `record` only if the current revision is `expectedRev` (0 = nothing stored yet). Returns whether it did. */
  putIfRev(id: string, record: SyncRecord, expectedRev: number, ttlSeconds: number): Promise<boolean>
  delete(id: string): Promise<boolean>
}

const PREFIX = 'cvify:sync:'

export function createMemorySyncStore(now: () => number = Date.now): SyncStore {
  const items = new Map<string, { record: SyncRecord; expires: number }>()
  const read = (id: string) => {
    const entry = items.get(PREFIX + id)
    if (!entry) return undefined
    if (entry.expires <= now()) {
      items.delete(PREFIX + id)
      return undefined
    }
    return entry
  }
  return {
    async get(id) {
      return read(id)?.record ?? null
    },
    async putIfRev(id, record, expectedRev, ttl) {
      if ((read(id)?.record.rev ?? 0) !== expectedRev) return false
      items.set(PREFIX + id, { record, expires: now() + ttl * 1000 })
      return true
    },
    async delete(id) {
      return items.delete(PREFIX + id)
    },
  }
}

// Compare-and-set has to be atomic, so it runs as one Lua script inside Redis.
const PUT_IF_REV = `
local current = redis.call('GET', KEYS[1])
local rev = 0
if current then rev = cjson.decode(current).rev end
if rev ~= tonumber(ARGV[1]) then return 0 end
redis.call('SET', KEYS[1], ARGV[2], 'EX', ARGV[3])
return 1
`

export function createRestSyncStore(url: string, token: string, fetchImpl: typeof fetch = fetch): SyncStore {
  const call = restCommand(url, token, fetchImpl)
  return {
    async get(id) {
      const raw = await call(['GET', PREFIX + id])
      if (typeof raw !== 'string') return null
      try {
        return JSON.parse(raw) as SyncRecord
      } catch {
        return null
      }
    },
    async putIfRev(id, record, expectedRev, ttl) {
      return Number(await call(['EVAL', PUT_IF_REV, 1, PREFIX + id, expectedRev, JSON.stringify(record), ttl])) === 1
    },
    async delete(id) {
      return Number(await call(['DEL', PREFIX + id])) > 0
    },
  }
}

let cached: { store: SyncStore | null } | undefined

/** The same backends as the short links: Upstash / Vercel KV, an in-memory store for development, or nothing. */
export function getSyncStore(env: NodeJS.ProcessEnv = process.env): SyncStore | null {
  if (env === process.env && cached) return cached.store
  const credentials = restCredentials(env)
  let store: SyncStore | null = null
  if (credentials) store = createRestSyncStore(credentials.url, credentials.token)
  else if (memoryStoreAllowed(env)) store = createMemorySyncStore()
  if (env === process.env) cached = { store }
  return store
}
