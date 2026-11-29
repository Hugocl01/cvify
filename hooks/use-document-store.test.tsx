// @vitest-environment jsdom
import { StrictMode } from 'react'
import { act, cleanup, renderHook, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createBlankDocument } from '@/lib/document-normalize'
import { __resetDocumentStorageForTests, loadDocuments, savePendingDocument } from '@/lib/document-storage'
import type { ResumeData } from '@/types/resume'
import { resetBrowserStorage } from './test-utils'
import { useDocumentStore } from './use-document-store'
import { useUndoShortcuts } from './use-undo-shortcuts'

vi.mock('next-intl', async () => (await import('./test-utils')).nextIntlMock())
vi.mock('sonner', async () => (await import('./test-utils')).sonnerMock())

/** Waits until IndexedDB itself holds what the test expects (the "Saved" indicator can flip before a late edit is written). */
const untilStored = (check: (docs: Awaited<ReturnType<typeof loadDocuments>>) => boolean) =>
  waitFor(async () => expect(check(await loadDocuments())).toBe(true), { timeout: 4000 })

const summaryOf = (store: ReturnType<typeof useDocumentStore>) => (store.activeData as ResumeData).summary
const type = (store: ReturnType<typeof useDocumentStore>, summary: string) => store.setActiveData((prev) => ({ ...(prev as ResumeData), summary }))

async function mount() {
  const hook = renderHook(() => useDocumentStore())
  await waitFor(() => expect(hook.result.current.isLoaded).toBe(true))
  return hook
}

beforeEach(resetBrowserStorage)
afterEach(() => {
  cleanup() // unmounted hooks must not keep saving into the next test's storage
  vi.useRealTimers()
})

describe('loading', () => {
  it('starts with one blank CV when nothing is saved', async () => {
    const { result } = await mount()
    expect(result.current.documents).toHaveLength(1)
    expect(result.current.activeDocument?.kind).toBe('resume')
    expect(summaryOf(result.current)).toBe('')
  })

  it("migrates the old single-CV storage keys, once", async () => {
    localStorage.setItem('resume-builder-data', JSON.stringify({ summary: 'De antes' }))
    const { result, unmount } = await mount()
    expect(summaryOf(result.current)).toBe('De antes')
    expect(localStorage.getItem('resume-builder-data')).toBeNull()
    unmount()
  })

  it('still loads when an old storage key is damaged', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    localStorage.setItem('resume-builder-data', '{not json')
    localStorage.setItem('resume-builder-settings', JSON.stringify({ template: 'classic' }))
    const { result, unmount } = await mount()
    expect(result.current.isLoaded).toBe(true)
    expect(result.current.activeSettings.template).toBe('classic')
    unmount()
  })

  it('recovers edits that only made it to the synchronous copy when the page was closed', async () => {
    const doc = createBlankDocument('resume', 'Guardado a medias')
    if (doc.kind !== 'resume') throw new Error()
    savePendingDocument({ ...doc, data: { ...doc.data, summary: 'Escrito justo antes de cerrar' } })
    const { result } = await mount()
    expect(result.current.activeDocument?.name).toBe('Guardado a medias')
    expect(summaryOf(result.current)).toBe('Escrito justo antes de cerrar')
  })
})

describe('saving', () => {
  it('writes edits after a pause, and the next session finds them', async () => {
    const first = await mount()
    act(() => type(first.result.current, 'Mi resumen'))
    expect(first.result.current.saveStatus).toBe('saving')
    await untilStored((docs) => docs.some((doc) => doc.kind === 'resume' && doc.data.summary === 'Mi resumen'))
    await waitFor(() => expect(first.result.current.saveStatus).toBe('saved'))
    first.unmount()

    __resetDocumentStorageForTests() // as if the page had been reloaded: nothing cached in memory
    const second = await mount()
    expect(summaryOf(second.result.current)).toBe('Mi resumen')
  })
})

describe('undo and redo', () => {
  const at = (ms: number) => vi.setSystemTime(ms)

  it('turns a burst of typing into one step and a pause into the next', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    const { result } = await mount()

    at(10_000)
    act(() => type(result.current, 'h'))
    at(10_200)
    act(() => type(result.current, 'ho'))
    at(10_400)
    act(() => type(result.current, 'hol'))
    at(20_000) // a pause: a new step
    act(() => type(result.current, 'hola'))

    expect(result.current.canUndo).toBe(true)
    act(() => result.current.undo())
    expect(summaryOf(result.current)).toBe('hol')
    act(() => result.current.undo())
    expect(summaryOf(result.current)).toBe('')
    expect(result.current.canUndo).toBe(false)

    act(() => result.current.redo())
    expect(summaryOf(result.current)).toBe('hol')
    act(() => result.current.redo())
    expect(summaryOf(result.current)).toBe('hola')
    expect(result.current.canRedo).toBe(false)
  })

  it('undoes and redoes design changes (template, colour) like any other edit', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    const { result } = await mount()
    const original = result.current.activeSettings

    at(10_000)
    act(() => result.current.setActiveSettings((prev) => ({ ...prev, template: 'swiss' })))
    at(20_000)
    act(() => result.current.setActiveSettings((prev) => ({ ...prev, primaryColor: '#112233' })))

    act(() => result.current.undo())
    expect(result.current.activeSettings).toMatchObject({ template: 'swiss', primaryColor: original.primaryColor })
    act(() => result.current.undo())
    expect(result.current.activeSettings.template).toBe(original.template)
    expect(result.current.canUndo).toBe(false)

    act(() => result.current.redo())
    act(() => result.current.redo())
    expect(result.current.activeSettings).toMatchObject({ template: 'swiss', primaryColor: '#112233' })
  })

  it('keeps content and design apart in separate steps, and together when changed at once', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    const { result } = await mount()
    const original = result.current.activeSettings

    at(10_000)
    act(() => type(result.current, 'texto'))
    at(20_000)
    act(() => result.current.setActiveSettings((prev) => ({ ...prev, template: 'swiss' })))
    act(() => result.current.undo())
    expect(result.current.activeSettings.template).toBe(original.template)
    expect(summaryOf(result.current)).toBe('texto')

    // "Load the sample" changes both in the same instant: one step undoes both.
    at(30_000)
    act(() => {
      type(result.current, 'ejemplo')
      result.current.setActiveSettings((prev) => ({ ...prev, contentLanguage: 'en' }))
    })
    act(() => result.current.undo())
    expect(summaryOf(result.current)).toBe('texto')
    expect(result.current.activeSettings.contentLanguage).toBe(original.contentLanguage)
  })

  it('steps back twice when undo is pressed twice before a render', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    const { result } = await mount()
    at(10_000)
    act(() => type(result.current, 'uno'))
    at(20_000)
    act(() => type(result.current, 'dos'))
    act(() => {
      result.current.undo()
      result.current.undo()
    })
    expect(summaryOf(result.current)).toBe('')
  })

  it('forgets the redo steps once something new is typed', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    const { result } = await mount()
    at(10_000)
    act(() => type(result.current, 'uno'))
    at(20_000)
    act(() => type(result.current, 'dos'))
    act(() => result.current.undo())
    expect(result.current.canRedo).toBe(true)

    at(30_000)
    act(() => type(result.current, 'tres'))
    expect(result.current.canRedo).toBe(false)
  })

  it('answers Ctrl/Cmd+Z, Shift+Z and Ctrl+Y once the editor wires up the shortcuts', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    const hook = renderHook(() => {
      const store = useDocumentStore()
      useUndoShortcuts(store.undo, store.redo)
      return store
    })
    await waitFor(() => expect(hook.result.current.isLoaded).toBe(true))
    const { result } = hook
    at(10_000)
    act(() => type(result.current, 'uno'))

    act(() => void window.dispatchEvent(new KeyboardEvent('keydown', { key: 'z', ctrlKey: true })))
    expect(summaryOf(result.current)).toBe('')
    act(() => void window.dispatchEvent(new KeyboardEvent('keydown', { key: 'z', metaKey: true, shiftKey: true })))
    expect(summaryOf(result.current)).toBe('uno')
    act(() => void window.dispatchEvent(new KeyboardEvent('keydown', { key: 'z', ctrlKey: true })))
    act(() => void window.dispatchEvent(new KeyboardEvent('keydown', { key: 'y', ctrlKey: true })))
    expect(summaryOf(result.current)).toBe('uno')
  })

  it('leaves Ctrl+Z to fields inside a dialog', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    const hook = renderHook(() => {
      const store = useDocumentStore()
      useUndoShortcuts(store.undo, store.redo)
      return store
    })
    await waitFor(() => expect(hook.result.current.isLoaded).toBe(true))
    at(10_000)
    act(() => type(hook.result.current, 'uno'))

    const dialog = document.createElement('div')
    dialog.setAttribute('role', 'dialog')
    const field = document.createElement('textarea')
    dialog.append(field)
    document.body.append(dialog)
    const event = new KeyboardEvent('keydown', { key: 'z', ctrlKey: true, bubbles: true, cancelable: true })
    act(() => void field.dispatchEvent(event))
    expect(event.defaultPrevented).toBe(false)
    expect(summaryOf(hook.result.current)).toBe('uno')
    dialog.remove()
  })

  it('does not take over Ctrl+Z on its own (outside the editor)', async () => {
    const { result } = await mount()
    act(() => type(result.current, 'uno'))
    const event = new KeyboardEvent('keydown', { key: 'z', ctrlKey: true, cancelable: true })
    act(() => void window.dispatchEvent(event))
    expect(event.defaultPrevented).toBe(false)
    expect(summaryOf(result.current)).toBe('uno')
  })

  it('starts from a clean history in each document', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    const { result } = await mount()
    const firstId = result.current.activeId
    at(10_000)
    act(() => type(result.current, 'solo en el primero'))
    expect(result.current.canUndo).toBe(true)

    act(() => result.current.createResumeDocument())
    expect(result.current.activeId).not.toBe(firstId)
    expect(result.current.canUndo).toBe(false)
  })
})

describe('several documents', () => {
  it('keeps each document\'s edits when switching between them', async () => {
    const { result } = await mount()
    const firstId = result.current.activeId
    act(() => type(result.current, 'primero'))

    act(() => result.current.createResumeDocument())
    const secondId = result.current.activeId
    act(() => type(result.current, 'segundo'))

    act(() => result.current.switchDocument(firstId))
    expect(summaryOf(result.current)).toBe('primero')
    act(() => result.current.switchDocument(secondId))
    expect(summaryOf(result.current)).toBe('segundo')
  })

  it('numbers new documents and applies the chosen template', async () => {
    const { result } = await mount()
    act(() => result.current.createResumeDocument('nordic'))
    expect(result.current.activeDocument?.name).toContain('newDocumentName')
    expect(result.current.activeSettings.template).toBe('nordic')

    act(() => result.current.createCoverLetterDocument('impact'))
    expect(result.current.activeDocument?.kind).toBe('cover-letter')
    expect(result.current.activeSettings.template).toBe('impact')
  })

  it('duplicates the live edits, even those still waiting for the debounced save', async () => {
    const { result } = await mount()
    const sourceId = result.current.activeId
    act(() => type(result.current, 'recién escrito'))

    act(() => result.current.duplicateDocument(sourceId))
    expect(result.current.activeId).not.toBe(sourceId)
    expect(summaryOf(result.current)).toBe('recién escrito')
    expect(result.current.activeDocument?.name).toContain('copySuffix')
  })

  it('renames a document', async () => {
    const { result } = await mount()
    act(() => result.current.renameDocument(result.current.activeId, 'CV para Acme'))
    expect(result.current.activeDocument?.name).toBe('CV para Acme')
  })

  it('moves to another document when the active one is deleted, and never ends up with none', async () => {
    const { result } = await mount()
    const firstId = result.current.activeId
    act(() => result.current.createResumeDocument())
    const secondId = result.current.activeId

    act(() => result.current.deleteDocument(secondId))
    expect(result.current.documents.map((d) => d.id)).toEqual([firstId])
    expect(result.current.activeId).toBe(firstId)

    act(() => result.current.deleteDocument(firstId))
    expect(result.current.documents).toHaveLength(1)
    expect(result.current.activeId).not.toBe(firstId)
    expect(result.current.activeId).toBe(result.current.documents[0].id)
  })

  it('remembers which document was open', async () => {
    const first = await mount()
    const firstId = first.result.current.activeId
    act(() => first.result.current.createResumeDocument())
    await untilStored((docs) => docs.length === 2)
    act(() => first.result.current.switchDocument(firstId))
    first.unmount()

    __resetDocumentStorageForTests()
    const second = await mount()
    expect(second.result.current.activeId).toBe(firstId)
  })
})

describe('importing', () => {
  it('adds a document with sane defaults and switches to it', async () => {
    const { result } = await mount()
    act(() => result.current.importDocument({ name: 'Importado', data: { summary: 'Hola', experiences: 'roto' }, settings: { template: 'no-existe' } }))
    expect(result.current.activeDocument?.name).toBe('Importado')
    expect(summaryOf(result.current)).toBe('Hola')
    expect((result.current.activeData as ResumeData).experiences).toEqual([]) // a damaged field falls back to its default
    expect(result.current.documents).toHaveLength(2)
  })

  it('imports a backup as new documents without replacing the open one', async () => {
    const { result } = await mount()
    const openId = result.current.activeId
    const backup = [createBlankDocument('resume', 'A'), createBlankDocument('cover-letter', 'B')]
    act(() => result.current.importDocuments(backup))
    expect(result.current.documents.map((d) => d.name)).toEqual([expect.any(String), 'A', 'B'])
    expect(result.current.activeId).toBe(openId)
    expect(new Set(result.current.documents.map((d) => d.id)).size).toBe(3) // fresh ids: nothing overwritten
  })
})

describe('switched off', () => {
  it('reads nothing and leaves the keyboard alone until it is turned on', async () => {
    const { result, rerender } = renderHook(({ enabled }) => useDocumentStore({ enabled }), { initialProps: { enabled: false } })
    await new Promise((resolve) => setTimeout(resolve, 50))
    expect(result.current.isLoaded).toBe(false)
    expect(result.current.documents).toEqual([])

    const event = new KeyboardEvent('keydown', { key: 'z', ctrlKey: true, cancelable: true })
    window.dispatchEvent(event)
    expect(event.defaultPrevented).toBe(false) // a landing-page input keeps its native undo

    rerender({ enabled: true })
    await waitFor(() => expect(result.current.isLoaded).toBe(true))
    expect(result.current.documents).toHaveLength(1)
  })
})

describe('under React strict mode', () => {
  it('deletes a document once, however many times React runs it', async () => {
    const hook = renderHook(() => useDocumentStore(), { wrapper: StrictMode })
    await waitFor(() => expect(hook.result.current.isLoaded).toBe(true))
    const firstId = hook.result.current.activeId
    act(() => hook.result.current.createResumeDocument())
    const secondId = hook.result.current.activeId
    act(() => hook.result.current.createResumeDocument())

    act(() => hook.result.current.deleteDocument(secondId))
    expect(hook.result.current.documents.map((d) => d.id)).not.toContain(secondId)
    expect(hook.result.current.documents).toHaveLength(2)
    expect(hook.result.current.documents.map((d) => d.id)).toContain(firstId)
  })
})

describe('two tabs of one browser', () => {
  beforeEach(async () => {
    // jsdom has no BroadcastChannel; Node's talks between instances in one thread, which is all two "tabs" need here.
    vi.stubGlobal('BroadcastChannel', (await import('node:worker_threads')).BroadcastChannel)
  })
  afterEach(() => vi.unstubAllGlobals())

  // The second tab opens once the first has saved its starter document, as when a person opens another tab.
  const twoTabs = async () => {
    const a = await mount()
    await untilStored((docs) => docs.length === 1)
    const b = await mount()
    return { a, b }
  }

  it('shows a document made in one tab in the other, without a reload', async () => {
    const { a, b } = await twoTabs()
    act(() => a.result.current.createResumeDocument())
    await waitFor(() => expect(b.result.current.documents).toHaveLength(2), { timeout: 4000 })
    expect(b.result.current.documents.map((d) => d.id)).toContain(a.result.current.activeId)
  })

  it("doesn't let the other tab erase it by saving its own, older list", async () => {
    const { a, b } = await twoTabs()
    act(() => a.result.current.createResumeDocument())
    await untilStored((docs) => docs.length === 2)
    // Before the message arrives, the second tab edits and saves.
    act(() => type(b.result.current, 'escrito en la otra pestaña'))
    await waitFor(() => expect(b.result.current.documents).toHaveLength(2), { timeout: 4000 })
    await new Promise((resolve) => setTimeout(resolve, 900)) // let both tabs finish saving
    expect((await loadDocuments()).length).toBe(2)
  })

  it('removes a document deleted in the other tab', async () => {
    const { a, b } = await twoTabs()
    act(() => a.result.current.createResumeDocument())
    await waitFor(() => expect(b.result.current.documents).toHaveLength(2), { timeout: 4000 })
    const doomed = a.result.current.activeId

    act(() => a.result.current.deleteDocument(doomed))
    await waitFor(() => expect(b.result.current.documents.map((d) => d.id)).not.toContain(doomed), { timeout: 4000 })
  })
})
