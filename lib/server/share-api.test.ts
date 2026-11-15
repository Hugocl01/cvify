import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createShare, deleteShare, readShare, status, MAX_CIPHERTEXT_CHARS, RATE_LIMIT } from './share-api'
import { createMemoryStore, createRestStore, getShareStore, type ShareStore } from './share-store'

const IV = 'AAAAAAAAAAAAAAAA' // 16 base64url chars = 12 bytes
const post = (body: unknown, headers: Record<string, string> = {}) =>
  new Request('http://localhost/api/share', { method: 'POST', body: typeof body === 'string' ? body : JSON.stringify(body), headers: { 'content-type': 'application/json', ...headers } })

let store: ShareStore
beforeEach(() => {
  store = createMemoryStore()
})

describe('status', () => {
  it('reports whether short links are available', async () => {
    expect((await status(store).json()).enabled).toBe(true)
    expect((await status(null).json()).enabled).toBe(false)
  })
})

describe('createShare', () => {
  it('stores a ciphertext and returns an id, a delete token and an expiry', async () => {
    const res = await createShare(post({ ct: 'abc_DEF-123', iv: IV, ttlDays: 7 }), store)
    expect(res.status).toBe(201)
    const { id, deleteToken, expiresAt } = await res.json()
    expect(id).toMatch(/^[A-Za-z0-9_-]{8,16}$/)
    expect(deleteToken.length).toBeGreaterThan(20)
    expect(expiresAt).toBeGreaterThan(Date.now() + 6 * 86400_000)
    expect(await (await readShare(id, store)).json()).toEqual({ ct: 'abc_DEF-123', iv: IV })
  })

  it('never stores the delete token itself', async () => {
    const { id, deleteToken } = await (await createShare(post({ ct: 'abc', iv: IV }), store)).json()
    expect(JSON.stringify(await store.get(id))).not.toContain(deleteToken)
  })

  it.each([
    ['not json', 'nope'],
    ['missing fields', {}],
    ['ct with unsafe characters', { ct: '<script>', iv: IV }],
    ['iv of the wrong length', { ct: 'abc', iv: 'short' }],
    ['unsupported ttl', { ct: 'abc', iv: IV, ttlDays: 3650 }],
  ])('rejects %s', async (_name, body) => {
    expect((await createShare(post(body), store)).status).toBe(400)
  })

  it('rejects oversized payloads', async () => {
    const res = await createShare(post({ ct: 'a'.repeat(MAX_CIPHERTEXT_CHARS + 1), iv: IV }), store)
    expect(res.status).toBe(413)
  })

  it('refuses cross-origin writes', async () => {
    const res = await createShare(post({ ct: 'abc', iv: IV }, { origin: 'https://evil.example', host: 'localhost' }), store)
    expect(res.status).toBe(403)
    const ok = await createShare(post({ ct: 'abc', iv: IV }, { origin: 'http://localhost', host: 'localhost' }), store)
    expect(ok.status).toBe(201)
  })

  it('rate-limits per client', async () => {
    const send = () => createShare(post({ ct: 'abc', iv: IV }, { 'x-forwarded-for': '203.0.113.9' }), store)
    for (let i = 0; i < RATE_LIMIT.max; i++) expect((await send()).status).toBe(201)
    const blocked = await send()
    expect(blocked.status).toBe(429)
    expect(blocked.headers.get('retry-after')).toBeTruthy()
    // another client is unaffected
    expect((await createShare(post({ ct: 'abc', iv: IV }, { 'x-forwarded-for': '198.51.100.1' }), store)).status).toBe(201)
  })

  it("can't be dodged by writing a fake address into x-forwarded-for", async () => {
    // A client controls the start of the list; the proxy appends the real address at the end.
    const send = (fake: number) =>
      createShare(post({ ct: 'abc', iv: IV }, { 'x-forwarded-for': `10.0.0.${fake}, 203.0.113.9` }), store)
    for (let i = 0; i < RATE_LIMIT.max; i++) expect((await send(i)).status).toBe(201)
    expect((await send(99)).status).toBe(429)
  })

  it('prefers the address the platform sets over forwarded headers', async () => {
    const send = (forwarded: string) =>
      createShare(post({ ct: 'abc', iv: IV }, { 'x-vercel-forwarded-for': '203.0.113.9', 'x-forwarded-for': forwarded }), store)
    for (let i = 0; i < RATE_LIMIT.max; i++) expect((await send(`10.0.0.${i}`)).status).toBe(201)
    expect((await send('10.9.9.9')).status).toBe(429)
  })

  it('is a 404 when short links are not configured', async () => {
    expect((await createShare(post({ ct: 'abc', iv: IV }), null)).status).toBe(404)
  })
})

describe('readShare / deleteShare', () => {
  it('returns 404 for unknown or malformed ids', async () => {
    expect((await readShare('does-not-exist', store)).status).toBe(404)
    expect((await readShare('../../etc/passwd', store)).status).toBe(404)
  })

  it('only the holder of the delete token can revoke', async () => {
    const { id, deleteToken } = await (await createShare(post({ ct: 'abc', iv: IV }), store)).json()
    const del = (token?: string) => deleteShare(new Request(`http://localhost/api/share/${id}`, { method: 'DELETE', headers: token ? { 'x-delete-token': token } : {} }), id, store)

    expect((await del()).status).toBe(403)
    expect((await del('wrong-token')).status).toBe(403)
    expect((await readShare(id, store)).status).toBe(200)

    expect((await del(deleteToken)).status).toBe(204)
    expect((await readShare(id, store)).status).toBe(404)
    expect((await del(deleteToken)).status).toBe(404)
  })
})

describe('memory store expiry', () => {
  it('drops records after their TTL', async () => {
    let now = 1_000_000
    const timed = createMemoryStore(() => now)
    await timed.put('abcdefgh', { ct: 'x', iv: IV, deleteHash: 'h', createdAt: now }, 10)
    expect(await timed.get('abcdefgh')).not.toBeNull()
    now += 11_000
    expect(await timed.get('abcdefgh')).toBeNull()
  })
})

describe('REST store (Upstash / Vercel KV)', () => {
  it('speaks the Redis REST protocol with a bearer token', async () => {
    const calls: unknown[][] = []
    const fetchMock = vi.fn(async (_url: string, init: RequestInit) => {
      calls.push([JSON.parse(init.body as string), (init.headers as Record<string, string>).Authorization])
      const command = JSON.parse(init.body as string) as string[]
      const result = command[0] === 'GET' ? JSON.stringify({ ct: 'x', iv: IV, deleteHash: 'h', createdAt: 1 }) : command[0] === 'INCR' ? 1 : command[0] === 'DEL' ? 1 : 'OK'
      return new Response(JSON.stringify({ result }), { status: 200 })
    })
    const rest = createRestStore('https://redis.example', 'tkn', fetchMock as unknown as typeof fetch)

    await rest.put('abc', { ct: 'x', iv: IV, deleteHash: 'h', createdAt: 1 }, 60)
    expect((await rest.get('abc'))?.ct).toBe('x')
    expect(await rest.delete('abc')).toBe(true)
    expect(await rest.hit('k', 3600)).toBe(1)

    expect(calls[0][0]).toEqual(['SET', 'cvify:share:abc', JSON.stringify({ ct: 'x', iv: IV, deleteHash: 'h', createdAt: 1 }), 'EX', 60])
    expect(calls[0][1]).toBe('Bearer tkn')
    expect(calls[1][0]).toEqual(['GET', 'cvify:share:abc'])
    // the first hit also sets the window's expiry
    expect(calls.map((c) => (c[0] as string[])[0])).toEqual(['SET', 'GET', 'DEL', 'INCR', 'EXPIRE'])
  })

  it('surfaces store failures instead of pretending to succeed', async () => {
    const rest = createRestStore('https://redis.example', 'tkn', (async () => new Response('', { status: 500 })) as unknown as typeof fetch)
    await expect(rest.get('abc')).rejects.toThrow()
  })
})

describe('getShareStore selection', () => {
  it('prefers Upstash, then Vercel KV names', () => {
    expect(getShareStore({ UPSTASH_REDIS_REST_URL: 'https://a', UPSTASH_REDIS_REST_TOKEN: 't', NODE_ENV: 'production' } as NodeJS.ProcessEnv)).not.toBeNull()
    expect(getShareStore({ KV_REST_API_URL: 'https://a', KV_REST_API_TOKEN: 't', NODE_ENV: 'production' } as NodeJS.ProcessEnv)).not.toBeNull()
  })

  it('is off in production without configuration, on in development or when forced to memory', () => {
    expect(getShareStore({ NODE_ENV: 'production' } as NodeJS.ProcessEnv)).toBeNull()
    expect(getShareStore({ NODE_ENV: 'production', SHARE_STORE: 'memory' } as NodeJS.ProcessEnv)).not.toBeNull()
    expect(getShareStore({ NODE_ENV: 'development' } as NodeJS.ProcessEnv)).not.toBeNull()
  })
})
