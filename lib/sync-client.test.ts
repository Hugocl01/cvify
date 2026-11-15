import { describe, expect, it } from 'vitest'
import { createBlankDocument } from './document-normalize'
import { serverFetch } from './server/sync-fake-fetch'
import { createMemorySyncStore } from './server/sync-store'
import { deriveSyncKeys, encryptSync, newSyncCode, parseSyncCode } from './sync-crypto'
import { deleteRemoteSync, fetchSyncStatus, syncState, SyncError } from './sync-client'
import type { SyncState } from './sync-merge'
import type { CvifyDocument } from '@/types/document'

const NOW = 1_800_000_000_000
const doc = (id: string, updatedAt: number, name = id): CvifyDocument => ({ ...createBlankDocument('resume', name), id, updatedAt })
const state = (documents: CvifyDocument[], tombstones: Record<string, number> = {}): SyncState => ({ documents, tombstones })
const names = (s: SyncState) => s.documents.map((d) => d.name).sort()
const newSecret = () => parseSyncCode(newSyncCode())!

describe('two devices', () => {
  it('end up with the same documents', async () => {
    const fetchImpl = serverFetch(createMemorySyncStore())
    const secret = newSecret()

    const first = await syncState(secret, state([doc('a', 100, 'CV de Ana')]), { fetchImpl, now: NOW })
    expect(first).toMatchObject({ pushed: true, changedLocal: false })

    const second = await syncState(secret, state([doc('b', 100, 'Carta')]), { fetchImpl, now: NOW })
    expect(second).toMatchObject({ pushed: true, changedLocal: true })
    expect(names(second.state)).toEqual(['CV de Ana', 'Carta'])

    const firstAgain = await syncState(secret, first.state, { fetchImpl, now: NOW })
    expect(firstAgain.changedLocal).toBe(true)
    expect(names(firstAgain.state)).toEqual(['CV de Ana', 'Carta'])
  })

  it('upload nothing when nothing changed', async () => {
    const fetchImpl = serverFetch(createMemorySyncStore())
    const secret = newSecret()
    const local = state([doc('a', 100)])
    await syncState(secret, local, { fetchImpl, now: NOW })
    expect(await syncState(secret, local, { fetchImpl, now: NOW })).toMatchObject({ pushed: false, changedLocal: false })
  })

  it('carry an edit from one to the other, and a deletion too', async () => {
    const fetchImpl = serverFetch(createMemorySyncStore())
    const secret = newSecret()
    const both = state([doc('a', 100, 'antes'), doc('b', 100, 'b')])
    await syncState(secret, both, { fetchImpl, now: NOW })

    // Device 1 renames a and deletes b.
    const edited = state([doc('a', 200, 'después')], { b: NOW - 1000 })
    await syncState(secret, edited, { fetchImpl, now: NOW })

    const device2 = await syncState(secret, both, { fetchImpl, now: NOW })
    expect(names(device2.state)).toEqual(['después'])
  })

  it('never write anything readable to the server', async () => {
    const store = createMemorySyncStore()
    const secret = newSecret()
    await syncState(secret, state([doc('a', 100, 'Ana Pérez — datos privados')]), { fetchImpl: serverFetch(store), now: NOW })
    const { id } = await deriveSyncKeys(secret)
    const stored = JSON.stringify(await store.get(id))
    expect(stored).not.toContain('Ana')
    expect(stored).not.toContain('privados')
  })
})

describe('a device that uploads at the same time', () => {
  it('is merged in instead of overwritten', async () => {
    const store = createMemorySyncStore()
    const secret = newSecret()
    await syncState(secret, state([doc('a', 100, 'base')]), { fetchImpl: serverFetch(store), now: NOW })

    // While device 1 is about to upload, device 2 gets there first.
    let intervened = false
    const racing = serverFetch(store, {
      beforePut: async () => {
        if (intervened) return
        intervened = true
        await syncState(secret, state([doc('a', 100, 'base'), doc('c', 150, 'de otro dispositivo')]), { fetchImpl: serverFetch(store), now: NOW })
      },
    })
    const result = await syncState(secret, state([doc('a', 100, 'base'), doc('b', 120, 'mío')]), { fetchImpl: racing, now: NOW })
    expect(names(result.state)).toEqual(['base', 'de otro dispositivo', 'mío'])

    const verify = await syncState(secret, state([]), { fetchImpl: serverFetch(store), now: NOW })
    expect(names(verify.state)).toEqual(['base', 'de otro dispositivo', 'mío'])
  })

  it('gives up with a conflict if it keeps losing the race', async () => {
    const store = createMemorySyncStore()
    const secret = newSecret()
    await syncState(secret, state([doc('a', 100)]), { fetchImpl: serverFetch(store), now: NOW })
    let n = 0
    const always = serverFetch(store, {
      beforePut: async () => {
        await syncState(secret, state([doc('a', 100), doc(`x${n++}`, 100)]), { fetchImpl: serverFetch(store), now: NOW })
      },
    })
    await expect(syncState(secret, state([doc('a', 100), doc('mine', 100)]), { fetchImpl: always, now: NOW })).rejects.toMatchObject({ code: 'conflict' })
  })
})

describe('joining', () => {
  it('fails on a code that no group uses, instead of starting a new group', async () => {
    const store = createMemorySyncStore()
    const typo = newSecret()
    await expect(syncState(typo, state([doc('a', 100)]), { fetchImpl: serverFetch(store), mustExist: true })).rejects.toMatchObject({ code: 'notFound' })
    const { id } = await deriveSyncKeys(typo)
    expect(await store.get(id)).toBeNull()
  })

  it('works on a code that does exist', async () => {
    const store = createMemorySyncStore()
    const secret = newSecret()
    await syncState(secret, state([doc('a', 100, 'del primero')]), { fetchImpl: serverFetch(store), now: NOW })
    const joined = await syncState(secret, state([]), { fetchImpl: serverFetch(store), mustExist: true, now: NOW })
    expect(names(joined.state)).toEqual(['del primero'])
  })
})

describe('failures', () => {
  it('say so when sync is not available on the server', async () => {
    await expect(syncState(newSecret(), state([doc('a', 100)]), { fetchImpl: serverFetch(null) })).rejects.toMatchObject({ code: 'disabled' })
    expect(await fetchSyncStatus(serverFetch(null))).toBe(false)
    expect(await fetchSyncStatus(serverFetch(createMemorySyncStore()))).toBe(true)
  })

  it('report a network failure', async () => {
    const offline = (async () => {
      throw new TypeError('Failed to fetch')
    }) as unknown as typeof fetch
    await expect(syncState(newSecret(), state([]), { fetchImpl: offline })).rejects.toMatchObject({ code: 'network' })
    expect(await fetchSyncStatus(offline)).toBe(false)
  })

  it('refuse data that was not written with this code', async () => {
    const store = createMemorySyncStore()
    const mine = newSecret()
    const { id } = await deriveSyncKeys(mine)
    // Someone (or a bug) stored a blob under my address with a different key.
    const other = await deriveSyncKeys(newSecret())
    await store.putIfRev(id, { ...(await encryptSync(other, 'x')), rev: 1, writeHash: 'h', updatedAt: 1 }, 0, 60)
    await expect(syncState(mine, state([doc('a', 100)]), { fetchImpl: serverFetch(store) })).rejects.toMatchObject({ code: 'forbidden' })
  })

  it('refuse to overwrite a blob it cannot read', async () => {
    const store = createMemorySyncStore()
    const secret = newSecret()
    const keys = await deriveSyncKeys(secret)
    // Properly encrypted with my key, but not a document set.
    await store.putIfRev(keys.id, { ...(await encryptSync(keys, 'esto no es un conjunto de documentos')), rev: 1, writeHash: 'h', updatedAt: 1 }, 0, 60)
    const before = await store.get(keys.id)
    await expect(syncState(secret, state([doc('a', 100)]), { fetchImpl: serverFetch(store) })).rejects.toBeInstanceOf(SyncError)
    expect(await store.get(keys.id)).toEqual(before)
  })

  it('report a blob that is too large', async () => {
    const fetchImpl = serverFetch(createMemorySyncStore())
    const huge = doc('a', 100)
    if (huge.kind !== 'resume') throw new Error()
    // Random text doesn't compress, so this really exceeds the cap.
    const noise = Array.from({ length: 1_500_000 }, () => String.fromCharCode(33 + Math.floor(Math.random() * 90))).join('')
    huge.data = { ...huge.data, summary: noise }
    await expect(syncState(newSecret(), state([huge]), { fetchImpl })).rejects.toMatchObject({ code: 'tooLarge' })
  })
})

describe('turning sync off', () => {
  it('removes the data from the server but only for the holder of the code', async () => {
    const store = createMemorySyncStore()
    const fetchImpl = serverFetch(store)
    const secret = newSecret()
    await syncState(secret, state([doc('a', 100)]), { fetchImpl })
    const { id } = await deriveSyncKeys(secret)

    expect(await deleteRemoteSync(newSecret(), fetchImpl)).toBe(true) // a stranger deleting an address that isn't there: nothing happens
    expect(await store.get(id)).not.toBeNull()
    expect(await deleteRemoteSync(secret, fetchImpl)).toBe(true)
    expect(await store.get(id)).toBeNull()
  })
})

describe('applications', () => {
  const application = (id: string, updatedAt: number, company: string) => ({ id, company, role: 'Dev', status: 'applied' as const, url: '', date: '2026-01-01', notes: '', followUpDate: '', resumeId: '', letterId: '', updatedAt })
  const withApps = (applications: ReturnType<typeof application>[], applicationTombstones: Record<string, number> = {}): SyncState => ({ documents: [], tombstones: {}, applications, applicationTombstones })

  it('travel between devices, and so do their deletions', async () => {
    const fetchImpl = serverFetch(createMemorySyncStore())
    const secret = newSecret()
    await syncState(secret, withApps([application('a', 100, 'Acme'), application('b', 100, 'Initech')]), { fetchImpl, now: NOW })

    const second = await syncState(secret, withApps([]), { fetchImpl, now: NOW })
    expect(second.state.applications!.map((a) => a.company).sort()).toEqual(['Acme', 'Initech'])

    await syncState(secret, withApps([application('a', 100, 'Acme')], { b: NOW - 1000 }), { fetchImpl, now: NOW })
    const third = await syncState(secret, second.state, { fetchImpl, now: NOW })
    expect(third.state.applications!.map((a) => a.company)).toEqual(['Acme'])
  })
})

describe('a new group', () => {
  it('is created even with nothing to put in it, so another device can join at once', async () => {
    const store = createMemorySyncStore()
    const secret = newSecret()
    const first = await syncState(secret, state([]), { fetchImpl: serverFetch(store), create: true, now: NOW })
    expect(first.pushed).toBe(true)
    await expect(syncState(secret, state([doc('a', 100)]), { fetchImpl: serverFetch(store), mustExist: true, now: NOW })).resolves.toMatchObject({ pushed: true })
  })

  it("isn't created by an ordinary round with nothing to share", async () => {
    const store = createMemorySyncStore()
    const result = await syncState(newSecret(), state([]), { fetchImpl: serverFetch(store), now: NOW })
    expect(result.pushed).toBe(false)
  })
})

describe('what the client reports', () => {
  it('how full the sync space is after an upload', async () => {
    const result = await syncState(newSecret(), state([doc('a', 100)]), { fetchImpl: serverFetch(createMemorySyncStore()), now: NOW })
    expect(result.usage).toBeGreaterThan(0)
    expect(result.usage).toBeLessThan(0.1)
  })

  it("the difference between the server's clock and its own", async () => {
    const base = serverFetch(createMemorySyncStore())
    const skewed = (async (...args: Parameters<typeof fetch>) => {
      const response = await base(...args)
      const headers = new Headers(response.headers)
      headers.set('date', new Date(Date.now() + 10 * 60_000).toUTCString())
      return new Response(response.body, { status: response.status, headers })
    }) as typeof fetch
    const result = await syncState(newSecret(), state([doc('a', 100)]), { fetchImpl: skewed, now: NOW })
    expect(result.clockSkewMs).toBeGreaterThan(9 * 60_000)
    expect(result.clockSkewMs).toBeLessThan(11 * 60_000)
  })

  it('no skew when the server does not say what time it is', async () => {
    const result = await syncState(newSecret(), state([doc('a', 100)]), { fetchImpl: serverFetch(createMemorySyncStore()), now: NOW })
    expect(result.clockSkewMs).toBeUndefined()
  })
})
