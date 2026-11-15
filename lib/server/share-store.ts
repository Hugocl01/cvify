/**
 * Where encrypted short-link payloads live. The server only ever holds ciphertext (see lib/share-crypto.ts).
 *
 *   * Upstash Redis / Vercel KV, over their REST API (no SDK): set UPSTASH_REDIS_REST_URL +
 *     UPSTASH_REDIS_REST_TOKEN (or Vercel KV's KV_REST_API_URL + KV_REST_API_TOKEN).
 *   * An in-memory store for local development and tests (SHARE_STORE=memory, or any non-production run).
 *     It is per-process, so it is NOT suitable for a serverless deployment.
 *   * Neither configured in production: short links are simply switched off and the app keeps using
 *     the serverless, fragment-only links.
 */

export interface StoredShare {
  ct: string
  iv: string
  /** SHA-256 (hex) of the delete token: the server can verify a revoke request but can't forge one. */
  deleteHash: string
  createdAt: number
}

export interface ShareStore {
  put(id: string, value: StoredShare, ttlSeconds: number): Promise<void>
  get(id: string): Promise<StoredShare | null>
  /** Returns whether something was removed. */
  delete(id: string): Promise<boolean>
  /** Atomically adds 1 to a counter that expires after `windowSeconds`; returns the new value. */
  hit(key: string, windowSeconds: number): Promise<number>
}

const PREFIX = 'cvify:share:'

// ---- in memory ----

export function createMemoryStore(now: () => number = Date.now): ShareStore {
  const items = new Map<string, { value: unknown; expires: number }>()
  const read = (key: string) => {
    const entry = items.get(key)
    if (!entry) return undefined
    if (entry.expires <= now()) {
      items.delete(key)
      return undefined
    }
    return entry
  }
  return {
    async put(id, value, ttl) {
      items.set(PREFIX + id, { value, expires: now() + ttl * 1000 })
    },
    async get(id) {
      return (read(PREFIX + id)?.value as StoredShare | undefined) ?? null
    },
    async delete(id) {
      return items.delete(PREFIX + id)
    },
    async hit(key, windowSeconds) {
      const existing = read(`rl:${key}`)
      const next = ((existing?.value as number | undefined) ?? 0) + 1
      items.set(`rl:${key}`, { value: next, expires: existing?.expires ?? now() + windowSeconds * 1000 })
      return next
    },
  }
}

// ---- Upstash / Vercel KV (REST) ----

/** Sends one Redis command over the REST API and returns its result. */
export function restCommand(url: string, token: string, fetchImpl: typeof fetch = fetch) {
  return async (command: (string | number)[]): Promise<unknown> => {
    const response = await fetchImpl(url, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(command),
      cache: 'no-store',
    })
    if (!response.ok) throw new Error(`Share store error ${response.status}`)
    const body = (await response.json()) as { result?: unknown; error?: string }
    if (body.error) throw new Error(body.error)
    return body.result
  }
}

/** The Upstash / Vercel KV credentials in the environment, if any. */
export function restCredentials(env: NodeJS.ProcessEnv = process.env): { url: string; token: string } | null {
  const url = env.UPSTASH_REDIS_REST_URL ?? env.KV_REST_API_URL
  const token = env.UPSTASH_REDIS_REST_TOKEN ?? env.KV_REST_API_TOKEN
  return url && token ? { url, token } : null
}

/** Whether the in-memory stores are allowed: local development and tests, never a production server by default. */
export function memoryStoreAllowed(env: NodeJS.ProcessEnv = process.env): boolean {
  return env.SHARE_STORE === 'memory' || env.NODE_ENV !== 'production'
}

export function createRestStore(url: string, token: string, fetchImpl: typeof fetch = fetch): ShareStore {
  const call = restCommand(url, token, fetchImpl)
  return {
    async put(id, value, ttl) {
      await call(['SET', PREFIX + id, JSON.stringify(value), 'EX', ttl])
    },
    async get(id) {
      const raw = await call(['GET', PREFIX + id])
      if (typeof raw !== 'string') return null
      try {
        return JSON.parse(raw) as StoredShare
      } catch {
        return null
      }
    },
    async delete(id) {
      return Number(await call(['DEL', PREFIX + id])) > 0
    },
    async hit(key, windowSeconds) {
      const count = Number(await call(['INCR', `rl:${key}`]))
      if (count === 1) await call(['EXPIRE', `rl:${key}`, windowSeconds])
      return count
    },
  }
}

// ---- selection ----

let cached: { store: ShareStore | null } | undefined

export function getShareStore(env: NodeJS.ProcessEnv = process.env): ShareStore | null {
  if (env === process.env && cached) return cached.store
  const credentials = restCredentials(env)
  let store: ShareStore | null = null
  if (credentials) store = createRestStore(credentials.url, credentials.token)
  else if (memoryStoreAllowed(env)) store = createMemoryStore()
  if (env === process.env) cached = { store }
  return store
}
