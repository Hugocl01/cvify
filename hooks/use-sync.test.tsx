// @vitest-environment jsdom
import { act, cleanup, renderHook, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createBlankDocument } from '@/lib/document-normalize'
import { serverFetch } from '@/lib/server/sync-fake-fetch'
import { createMemorySyncStore, type SyncStore } from '@/lib/server/sync-store'
import { syncState } from '@/lib/sync-client'
import { newSyncCode, parseSyncCode } from '@/lib/sync-crypto'
import type { SyncState } from '@/lib/sync-merge'
import { readSyncCode } from '@/lib/sync-storage'
import type { CvifyDocument } from '@/types/document'
import type { ResumeData } from '@/types/resume'
import { resetBrowserStorage } from './test-utils'
import { useDocumentStore } from './use-document-store'

vi.mock('next-intl', async () => (await import('./test-utils')).nextIntlMock())
vi.mock('sonner', async () => (await import('./test-utils')).sonnerMock())

let server: SyncStore
beforeEach(() => {
  resetBrowserStorage()
  server = createMemorySyncStore()
  vi.stubGlobal('fetch', serverFetch(server))
})
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

const resume = (id: string, name: string, summary = '', updatedAt = Date.now()): CvifyDocument => {
  const blank = createBlankDocument('resume', name)
  if (blank.kind !== 'resume') throw new Error()
  return { ...blank, id, name, updatedAt, data: { ...blank.data, summary, personalInfo: { ...blank.data.personalInfo, fullName: summary ? 'Ana' : '' } } }
}
const state = (documents: CvifyDocument[], tombstones: Record<string, number> = {}): SyncState => ({ documents, tombstones })
const names = (store: ReturnType<typeof useDocumentStore>) => store.documents.map((d) => d.name).sort()

/** What "another device" does: sync a set of documents into the same group, straight through the client. */
const otherDevice = (code: string, documents: CvifyDocument[], tombstones: Record<string, number> = {}) =>
  syncState(parseSyncCode(code)!, state(documents, tombstones))

async function mount() {
  const hook = renderHook(() => useDocumentStore())
  await waitFor(() => expect(hook.result.current.isLoaded).toBe(true))
  return hook
}
const type = (store: ReturnType<typeof useDocumentStore>, summary: string) => store.setActiveData((prev) => ({ ...(prev as ResumeData), summary }))

describe('turning sync on', () => {
  it('is off until asked', async () => {
    const { result } = await mount()
    expect(result.current.sync.enabled).toBe(false)
    expect(result.current.sync.code).toBeNull()
  })

  it('uploads the documents and remembers the code', async () => {
    const { result } = await mount()
    act(() => type(result.current, 'Mi resumen'))

    let code = ''
    await act(async () => {
      code = await result.current.sync.enable()
    })
    expect(code).toMatch(/^([A-Z2-7]{4}-){7}[A-Z2-7]{4}$/)
    expect(result.current.sync.enabled).toBe(true)
    expect(result.current.sync.status).toBe('synced')
    expect(readSyncCode()).toBe(code)

    // Another device that knows the code finds the document.
    const seen = await otherDevice(code, [])
    expect(seen.state.documents.map((d) => (d.data as ResumeData).summary)).toEqual(['Mi resumen'])
  })

  it('does not stay on when the first upload fails', async () => {
    vi.stubGlobal('fetch', serverFetch(null))
    const { result } = await mount()
    await act(async () => {
      await expect(result.current.sync.enable()).rejects.toMatchObject({ code: 'disabled' })
    })
    expect(result.current.sync.enabled).toBe(false)
    expect(readSyncCode()).toBeNull()
  })
})

describe('linking a second device', () => {
  it('brings in the other documents, and its own untouched starter makes way for them', async () => {
    const code = newSyncCode()
    await otherDevice(code, [resume('r1', 'CV de Ana', 'hola'), resume('r2', 'CV técnico', 'otro')])

    const { result } = await mount() // a fresh browser: one blank starter document
    expect(result.current.documents).toHaveLength(1)
    await act(async () => {
      await result.current.sync.join(code)
    })
    await waitFor(() => expect(names(result.current)).toEqual(['CV de Ana', 'CV técnico']))
    expect(result.current.documents.some((d) => d.id === result.current.activeId)).toBe(true)
    expect(result.current.sync.enabled).toBe(true)
  })

  it('merges with documents this device already has', async () => {
    const code = newSyncCode()
    await otherDevice(code, [resume('r1', 'Del otro', 'x')])

    const { result } = await mount()
    act(() => type(result.current, 'Escrito aquí'))
    await act(async () => {
      await result.current.sync.join(code)
    })
    expect(result.current.documents).toHaveLength(2)
    expect(names(result.current)).toContain('Del otro')
  })

  it("refuses a code nobody uses, and does not start syncing", async () => {
    const { result } = await mount()
    await act(async () => {
      await expect(result.current.sync.join(newSyncCode())).rejects.toMatchObject({ code: 'notFound' })
      await expect(result.current.sync.join('esto no es un código')).rejects.toMatchObject({ code: 'invalidCode' })
    })
    expect(result.current.sync.enabled).toBe(false)
    expect(readSyncCode()).toBeNull()
  })
})

describe('staying in step', () => {
  it('shows what another device added or changed', async () => {
    const { result } = await mount()
    act(() => type(result.current, 'Mío'))
    const mine = result.current.activeDocument!
    let code = ''
    await act(async () => {
      code = await result.current.sync.enable()
    })

    await otherDevice(code, [{ ...mine, name: 'Renombrado en el otro', updatedAt: Date.now() + 10_000 }, resume('nuevo', 'Nuevo del otro', 'z')])
    await act(async () => {
      await result.current.sync.syncNow()
    })
    await waitFor(() => expect(names(result.current)).toEqual(['Nuevo del otro', 'Renombrado en el otro']))
  })

  it('replaces the open document when the other device edited it last', async () => {
    const { result } = await mount()
    act(() => type(result.current, 'versión local'))
    const mine = result.current.activeDocument!
    let code = ''
    await act(async () => {
      code = await result.current.sync.enable()
    })

    const edited = { ...mine, updatedAt: Date.now() + 10_000, data: { ...(mine.data as ResumeData), summary: 'versión del otro' } } as CvifyDocument
    await otherDevice(code, [edited])
    await act(async () => {
      await result.current.sync.syncNow()
    })
    await waitFor(() => expect((result.current.activeData as ResumeData).summary).toBe('versión del otro'))
    expect(result.current.canUndo).toBe(false) // arriving changes aren't something to "undo" into
  })

  it('moves to another document when the open one was deleted on the other device', async () => {
    const { result } = await mount()
    act(() => type(result.current, 'primero'))
    const first = result.current.activeDocument!
    act(() => result.current.createResumeDocument())
    act(() => type(result.current, 'segundo'))
    let code = ''
    await act(async () => {
      code = await result.current.sync.enable()
    })
    expect(result.current.documents).toHaveLength(2)

    const secondId = result.current.activeId
    await otherDevice(code, [], { [secondId]: Date.now() + 10_000 })
    await act(async () => {
      await result.current.sync.syncNow()
    })
    await waitFor(() => expect(result.current.documents.map((d) => d.id)).toEqual([first.id]))
    expect(result.current.activeId).toBe(first.id)
  })

  it('carries a deletion made here to the other devices', async () => {
    const { result } = await mount()
    act(() => type(result.current, 'primero'))
    act(() => result.current.createResumeDocument())
    act(() => type(result.current, 'segundo'))
    let code = ''
    await act(async () => {
      code = await result.current.sync.enable()
    })
    const doomed = result.current.activeId

    act(() => result.current.deleteDocument(doomed))
    await act(async () => {
      await result.current.sync.syncNow()
    })
    const seen = await otherDevice(code, [])
    expect(seen.state.documents.map((d) => d.id)).not.toContain(doomed)
    expect(seen.state.tombstones[doomed]).toBeGreaterThan(0)
  })

  it('carries a rename to the other devices', async () => {
    const { result } = await mount()
    act(() => type(result.current, 'texto'))
    let code = ''
    await act(async () => {
      code = await result.current.sync.enable()
    })
    await new Promise((resolve) => setTimeout(resolve, 5)) // a later clock tick than the upload

    act(() => result.current.renameDocument(result.current.activeId, 'CV para Acme'))
    await act(async () => {
      await result.current.sync.syncNow()
    })
    const seen = await otherDevice(code, [])
    expect(seen.state.documents.map((d) => d.name)).toEqual(['CV para Acme'])
  })

  it('keeps what was typed while a round was in flight', async () => {
    const { result } = await mount()
    act(() => type(result.current, 'antes'))
    const mine = result.current.activeDocument!
    let code = ''
    await act(async () => {
      code = await result.current.sync.enable()
    })

    // The other device's version arrives, but the user types before it is applied.
    const edited = { ...mine, updatedAt: Date.now() + 10_000, data: { ...(mine.data as ResumeData), summary: 'del otro' } } as CvifyDocument
    await otherDevice(code, [edited])
    let release: () => void = () => {}
    const gate = new Promise<void>((resolve) => (release = resolve))
    const base = serverFetch(server)
    vi.stubGlobal('fetch', (async (...args: Parameters<typeof fetch>) => {
      const response = await base(...args)
      await gate // hold the download until the user has typed
      return response
    }) as typeof fetch)

    let round: Promise<void> = Promise.resolve()
    act(() => {
      round = result.current.sync.syncNow()
    })
    act(() => type(result.current, 'escribiendo mientras tanto'))
    release()
    await act(async () => {
      await round
    })
    expect((result.current.activeData as ResumeData).summary).toBe('escribiendo mientras tanto')
  })
})

describe('turning sync off', () => {
  it('forgets the code here, and can remove the copy on the server', async () => {
    const { result } = await mount()
    act(() => type(result.current, 'algo'))
    let code = ''
    await act(async () => {
      code = await result.current.sync.enable()
    })
    await act(async () => {
      await result.current.sync.disable({ deleteRemote: true })
    })
    expect(result.current.sync.enabled).toBe(false)
    expect(readSyncCode()).toBeNull()
    expect((await otherDevice(code, [])).state.documents).toEqual([]) // nothing left on the server to find
    expect(result.current.documents.length).toBeGreaterThan(0) // this device keeps its documents
  })
})

describe('applications and the rest', () => {
  const application = (id: string, company: string, updatedAt = Date.now()) => ({ id, company, role: 'Dev', status: 'applied' as const, url: '', date: '2026-01-01', notes: '', followUpDate: '', resumeId: '', letterId: '', updatedAt })

  it("brings the other device's applications into the local board, and sends this one's", async () => {
    const { applicationActions, getApplications } = await import('@/lib/applications-store')
    const code = newSyncCode()
    await syncState(parseSyncCode(code)!, { documents: [], tombstones: {}, applications: [application('remote', 'Del otro')], applicationTombstones: {} })

    const { result } = await mount()
    act(() => applicationActions.add({ company: 'Mía', role: 'Dev', status: 'wishlist', url: '', date: '2026-01-01', notes: '', followUpDate: '', resumeId: '', letterId: '' }))
    await act(async () => {
      await result.current.sync.join(code)
    })
    await waitFor(() => expect(getApplications().map((a) => a.company).sort()).toEqual(['Del otro', 'Mía']))

    const seen = await syncState(parseSyncCode(code)!, { documents: [], tombstones: {}, applications: [], applicationTombstones: {} })
    expect(seen.state.applications!.map((a) => a.company).sort()).toEqual(['Del otro', 'Mía'])
    act(() => applicationActions.replace([]))
  })

  it('creates the group on enabling even when there is nothing to share yet, so a second device can join', async () => {
    const { result } = await mount() // only an untouched starter document
    let code = ''
    await act(async () => {
      code = await result.current.sync.enable()
    })
    const second = await syncState(parseSyncCode(code)!, { documents: [resume('x', 'Otro', 'texto')], tombstones: {} }, { mustExist: true })
    expect(second.pushed).toBe(true)
  })

  it('reports how full the space is after uploading', async () => {
    const { result } = await mount()
    act(() => type(result.current, 'algo'))
    await act(async () => {
      await result.current.sync.enable()
    })
    expect(result.current.sync.usage).toBeGreaterThan(0)
  })
})
