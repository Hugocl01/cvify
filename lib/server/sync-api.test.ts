import { beforeEach, describe, expect, it } from 'vitest'
import { deleteSync, MAX_SYNC_CIPHERTEXT_CHARS, readSync, SYNC_RATE_LIMIT, syncStatus, writeSync } from './sync-api'
import { createMemoryStore } from './share-store'
import { createMemorySyncStore, createRestSyncStore, getSyncStore, type SyncStore } from './sync-store'

const ID = 'AAAAAAAAAAAAAAAAAAAAAA' // 22 base64url characters
const TOKEN = 'T'.repeat(43)
const OTHER_TOKEN = 'U'.repeat(43)
const IV = 'AAAAAAAAAAAAAAAA'

const put = (body: unknown, headers: Record<string, string> = {}, url = `http://localhost/api/sync/${ID}`) =>
  new Request(url, { method: 'PUT', body: typeof body === 'string' ? body : JSON.stringify(body), headers: { 'content-type': 'application/json', 'x-write-token': TOKEN, 'x-if-rev': '0', ...headers } })
const get = (headers: Record<string, string> = {}) => new Request(`http://localhost/api/sync/${ID}`, { headers })
const del = (headers: Record<string, string> = {}) => new Request(`http://localhost/api/sync/${ID}`, { method: 'DELETE', headers })

let store: SyncStore
let limits: ReturnType<typeof createMemoryStore>
beforeEach(() => {
  store = createMemorySyncStore()
  limits = createMemoryStore()
})

describe('status', () => {
  it('reports whether sync is available', async () => {
    expect((await syncStatus(store).json()).enabled).toBe(true)
    expect((await syncStatus(null).json()).enabled).toBe(false)
  })
})

describe('writing', () => {
  it('creates the group on the first write and counts revisions', async () => {
    const first = await writeSync(put({ ct: 'abc', iv: IV }), ID, store, limits)
    expect(first.status).toBe(200)
    expect(await first.json()).toEqual({ rev: 1 })

    const second = await writeSync(put({ ct: 'def', iv: IV }, { 'x-if-rev': '1' }), ID, store, limits)
    expect(await second.json()).toEqual({ rev: 2 })
    expect(await (await readSync(get(), ID, store, limits)).json()).toEqual({ ct: 'def', iv: IV, rev: 2 })
  })

  it('refuses a write based on an old revision, and says which one is current', async () => {
    await writeSync(put({ ct: 'abc', iv: IV }), ID, store, limits)
    await writeSync(put({ ct: 'def', iv: IV }, { 'x-if-rev': '1' }), ID, store, limits)
    const stale = await writeSync(put({ ct: 'zzz', iv: IV }, { 'x-if-rev': '1' }), ID, store, limits)
    expect(stale.status).toBe(409)
    expect(await stale.json()).toEqual({ error: 'conflict', rev: 2 })
    expect((await (await readSync(get(), ID, store, limits)).json()).ct).toBe('def') // nothing was overwritten
  })

  it('lets only one of two simultaneous first writes through', async () => {
    const [a, b] = await Promise.all([writeSync(put({ ct: 'aaa', iv: IV }), ID, store, limits), writeSync(put({ ct: 'bbb', iv: IV }), ID, store, limits)])
    expect([a.status, b.status].sort()).toEqual([200, 409])
  })

  it('only accepts writes that know the token the group was created with', async () => {
    await writeSync(put({ ct: 'abc', iv: IV }), ID, store, limits)
    const intruder = await writeSync(put({ ct: 'evil', iv: IV }, { 'x-write-token': OTHER_TOKEN, 'x-if-rev': '1' }), ID, store, limits)
    expect(intruder.status).toBe(403)
    expect((await (await readSync(get(), ID, store, limits)).json()).ct).toBe('abc')
  })

  it('never stores the token itself', async () => {
    await writeSync(put({ ct: 'abc', iv: IV }), ID, store, limits)
    expect(JSON.stringify(await store.get(ID))).not.toContain(TOKEN)
  })

  it.each([
    ['not json', 'nope', {}],
    ['ct with unsafe characters', { ct: '<script>', iv: IV }, {}],
    ['iv of the wrong length', { ct: 'abc', iv: 'AAAA' }, {}],
    ['missing fields', {}, {}],
    ['no write token', { ct: 'abc', iv: IV }, { 'x-write-token': '' }],
    ['a malformed write token', { ct: 'abc', iv: IV }, { 'x-write-token': 'short' }],
    ['no revision', { ct: 'abc', iv: IV }, { 'x-if-rev': '' }],
    ['a negative revision', { ct: 'abc', iv: IV }, { 'x-if-rev': '-1' }],
  ])('rejects %s', async (_name, body, headers) => {
    expect((await writeSync(put(body, headers), ID, store, limits)).status).toBe(400)
  })

  it('rejects an oversized blob', async () => {
    expect((await writeSync(put({ ct: 'a'.repeat(MAX_SYNC_CIPHERTEXT_CHARS + 1), iv: IV }), ID, store, limits)).status).toBe(413)
  })

  it('rejects an id that is not one', async () => {
    expect((await writeSync(put({ ct: 'abc', iv: IV }), 'short', store, limits)).status).toBe(404)
  })

  it('rejects writes from another origin', async () => {
    const res = await writeSync(put({ ct: 'abc', iv: IV }, { origin: 'https://evil.example', host: 'localhost' }), ID, store, limits)
    expect(res.status).toBe(403)
  })

  it('rate-limits writes per client', async () => {
    const send = (rev: number) => writeSync(put({ ct: 'abc', iv: IV }, { 'x-if-rev': String(rev), 'x-forwarded-for': '203.0.113.9' }), ID, store, limits)
    for (let i = 0; i < SYNC_RATE_LIMIT.writes; i++) expect((await send(i)).status).toBe(200)
    expect((await send(SYNC_RATE_LIMIT.writes)).status).toBe(429)
  })

  it('is a 404 when sync is not configured', async () => {
    expect((await writeSync(put({ ct: 'abc', iv: IV }), ID, null, limits)).status).toBe(404)
  })
})

describe('reading', () => {
  it('is a 404 for a group that does not exist', async () => {
    expect((await readSync(get(), ID, store, limits)).status).toBe(404)
  })

  it('never returns the write hash', async () => {
    await writeSync(put({ ct: 'abc', iv: IV }), ID, store, limits)
    expect(Object.keys(await (await readSync(get(), ID, store, limits)).json()).sort()).toEqual(['ct', 'iv', 'rev'])
  })

  it('rate-limits reads per client', async () => {
    const read = () => readSync(get({ 'x-forwarded-for': '203.0.113.7' }), ID, store, limits)
    for (let i = 0; i < SYNC_RATE_LIMIT.reads; i++) await read()
    expect((await read()).status).toBe(429)
  })
})

describe('deleting', () => {
  it('removes the data for the holder of the token only', async () => {
    await writeSync(put({ ct: 'abc', iv: IV }), ID, store, limits)
    expect((await deleteSync(del({ 'x-write-token': OTHER_TOKEN }), ID, store)).status).toBe(403)
    expect(await store.get(ID)).not.toBeNull()
    expect((await deleteSync(del({ 'x-write-token': TOKEN }), ID, store)).status).toBe(204)
    expect(await store.get(ID)).toBeNull()
  })

  it('treats a group that is already gone as done', async () => {
    expect((await deleteSync(del({ 'x-write-token': TOKEN }), ID, store)).status).toBe(204)
  })
})

describe('stores', () => {
  it('forget a group after its time to live', async () => {
    let now = 1_000
    const timed = createMemorySyncStore(() => now)
    await timed.putIfRev(ID, { ct: 'a', iv: IV, rev: 1, writeHash: 'x', updatedAt: now }, 0, 10)
    expect(await timed.get(ID)).not.toBeNull()
    now += 11_000
    expect(await timed.get(ID)).toBeNull()
  })

  it('talk to Redis through one atomic script for the compare-and-set', async () => {
    const commands: unknown[][] = []
    const fetchImpl = (async (_url: string, init: { body: string }) => {
      commands.push(JSON.parse(init.body))
      return new Response(JSON.stringify({ result: 1 }))
    }) as unknown as typeof fetch
    const rest = createRestSyncStore('https://redis.example', 'token', fetchImpl)
    expect(await rest.putIfRev(ID, { ct: 'a', iv: IV, rev: 1, writeHash: 'x', updatedAt: 1 }, 0, 60)).toBe(true)
    const [command, script, keys, key, expectedRev, , ttl] = commands[0]
    expect(command).toBe('EVAL')
    expect(script).toContain('cjson.decode')
    expect([keys, key, expectedRev, ttl]).toEqual([1, `cvify:sync:${ID}`, 0, 60])
  })

  it('are only picked when configured (or in development)', () => {
    expect(getSyncStore({ NODE_ENV: 'production' } as NodeJS.ProcessEnv)).toBeNull()
    expect(getSyncStore({ NODE_ENV: 'production', SHARE_STORE: 'memory' } as NodeJS.ProcessEnv)).not.toBeNull()
    expect(getSyncStore({ NODE_ENV: 'production', UPSTASH_REDIS_REST_URL: 'https://x', UPSTASH_REDIS_REST_TOKEN: 't' } as NodeJS.ProcessEnv)).not.toBeNull()
  })
})
