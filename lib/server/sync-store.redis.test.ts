import { describe, expect, it } from 'vitest'
import { createRestSyncStore, type SyncRecord } from './sync-store'

/**
 * The compare-and-set runs as a Lua script inside Redis, which the in-memory store can't exercise. This runs it
 * against a real one, only when asked:
 *
 *   TEST_REDIS_REST_URL=https://… TEST_REDIS_REST_TOKEN=… pnpm test lib/server/sync-store.redis
 *
 * Any Upstash database works (a free one is enough); locally, Redis plus Upstash's `serverless-redis-http` proxy.
 * It only touches keys under `cvify:sync:test-…` and removes them.
 */
const url = process.env.TEST_REDIS_REST_URL
const token = process.env.TEST_REDIS_REST_TOKEN

describe.skipIf(!url || !token)('REST sync store against a real Redis', () => {
  const store = createRestSyncStore(url!, token!)
  const id = `test-${Math.random().toString(36).slice(2, 12)}`.padEnd(22, 'x')
  const record = (rev: number, ct: string): SyncRecord => ({ ct, iv: 'AAAAAAAAAAAAAAAA', rev, writeHash: 'h', updatedAt: Date.now() })

  it('creates, updates in order and refuses a stale revision', async () => {
    try {
      expect(await store.get(id)).toBeNull()
      expect(await store.putIfRev(id, record(1, 'one'), 0, 60)).toBe(true)
      expect(await store.putIfRev(id, record(2, 'two'), 0, 60)).toBe(false) // based on a revision that is no longer current
      expect(await store.putIfRev(id, record(2, 'two'), 1, 60)).toBe(true)
      expect((await store.get(id))?.ct).toBe('two')
    } finally {
      await store.delete(id)
    }
    expect(await store.get(id)).toBeNull()
  })

  it('lets exactly one of several simultaneous writers through', async () => {
    try {
      const results = await Promise.all(Array.from({ length: 8 }, (_, i) => store.putIfRev(id, record(1, `writer-${i}`), 0, 60)))
      expect(results.filter(Boolean)).toHaveLength(1)
    } finally {
      await store.delete(id)
    }
  })

  it('expires what it stores', async () => {
    try {
      await store.putIfRev(id, record(1, 'brief'), 0, 1)
      await new Promise((resolve) => setTimeout(resolve, 2200))
      expect(await store.get(id)).toBeNull()
    } finally {
      await store.delete(id)
    }
  })
})
