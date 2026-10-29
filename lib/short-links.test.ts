import { beforeEach, describe, expect, it } from 'vitest'
import { createMemoryStore } from './server/share-store'
import { createShare, deleteShare, readShare } from './server/share-api'
import { createShortLink, forgetShortLink, loadShortShare, readShortLinks, revokeShortLink, saveShortLink } from './short-links'

// Wire the browser client straight to the real API handlers (no network, no Next): a true round trip.
const store = createMemoryStore()
const local = new Map<string, string>()

beforeEach(() => {
  local.clear()
  ;(globalThis as { localStorage?: unknown }).localStorage = {
    getItem: (k: string) => local.get(k) ?? null,
    setItem: (k: string, v: string) => void local.set(k, v),
    removeItem: (k: string) => void local.delete(k),
  }
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(typeof input === 'string' ? input : input.toString(), 'http://localhost')
    const request = new Request(url, init)
    if (url.pathname === '/api/share' && request.method === 'POST') return createShare(request, store)
    const id = url.pathname.split('/').pop()!
    if (request.method === 'DELETE') return deleteShare(request, id, store)
    return readShare(id, store)
  }) as typeof fetch
})

describe('short links, end to end', () => {
  const path = (id: string) => `/s/${id}`

  it('creates a link, opens it with the key from the fragment, and cannot be opened without it', async () => {
    const fragment = 'N4IgLgpg-fragmento-comprimido'
    const { id, url } = await createShortLink({ fragment, ttlDays: 30, origin: 'http://localhost', path })
    expect(url).toMatch(/^http:\/\/localhost\/s\/[\w-]+#[\w-]{43}$/)

    const key = url.split('#')[1]
    expect(await loadShortShare(id, key)).toBe(fragment)
    expect(await loadShortShare(id, 'a'.repeat(43))).toBeNull()
  })

  it('the server-side record holds only ciphertext', async () => {
    const secret = 'ana.perez@example.com'
    const { id } = await createShortLink({ fragment: secret, ttlDays: 7, origin: 'http://localhost', path })
    expect(JSON.stringify(await store.get(id))).not.toContain(secret)
  })

  it('revoking removes it for everyone', async () => {
    const { id, deleteToken, url } = await createShortLink({ fragment: 'x', ttlDays: 30, origin: 'http://localhost', path })
    expect(await revokeShortLink(id, 'not-the-token')).toBe(false)
    expect(await loadShortShare(id, url.split('#')[1])).toBe('x')
    expect(await revokeShortLink(id, deleteToken)).toBe(true)
    expect(await loadShortShare(id, url.split('#')[1])).toBeNull()
    expect(await revokeShortLink(id, deleteToken)).toBe(true) // already gone counts as done
  })
})

describe('local registry', () => {
  const link = (id: string, expiresAt: number) => ({ id, deleteToken: 't', url: `http://x/s/${id}#k`, expiresAt, docId: 'd1', createdAt: 1 })

  it('remembers links, newest first, and forgets expired ones', () => {
    saveShortLink(link('a', Date.now() + 10_000))
    saveShortLink(link('b', Date.now() + 10_000))
    saveShortLink(link('old', Date.now() - 1))
    expect(readShortLinks().map((l) => l.id)).toEqual(['b', 'a'])
    forgetShortLink('a')
    expect(readShortLinks().map((l) => l.id)).toEqual(['b'])
  })

  it('survives corrupt storage', () => {
    local.set('cvify-short-links', '{broken')
    expect(readShortLinks()).toEqual([])
  })
})
