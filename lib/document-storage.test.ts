import 'fake-indexeddb/auto'
import { IDBFactory } from 'fake-indexeddb'
import { beforeEach, describe, expect, it } from 'vitest'
import { __resetDocumentStorageForTests, clearPendingDocument, loadDocuments, saveDocuments, savePendingDocument, takePendingDocument } from './document-storage'
import { createBlankDocument } from './document-normalize'

const local = new Map<string, string>()

beforeEach(() => {
  ;(globalThis as { indexedDB: IDBFactory }).indexedDB = new IDBFactory()
  __resetDocumentStorageForTests()
  local.clear()
  ;(globalThis as { localStorage?: unknown }).localStorage = {
    getItem: (k: string) => local.get(k) ?? null,
    setItem: (k: string, v: string) => void local.set(k, v),
    removeItem: (k: string) => void local.delete(k),
  }
})

describe('document storage (IndexedDB)', () => {
  it('starts empty', async () => {
    expect(await loadDocuments()).toEqual([])
  })

  it('round-trips documents and keeps their order', async () => {
    const docs = [createBlankDocument('resume', 'B'), createBlankDocument('cover-letter', 'A'), createBlankDocument('resume', 'C')]
    await saveDocuments(docs)
    __resetDocumentStorageForTests()
    expect((await loadDocuments()).map((d) => d.name)).toEqual(['B', 'A', 'C'])
  })

  it('removes deleted documents and applies edits', async () => {
    const [a, b] = [createBlankDocument('resume', 'A'), createBlankDocument('resume', 'B')]
    await saveDocuments([a, b])
    await saveDocuments([{ ...a, name: 'A2' }])
    __resetDocumentStorageForTests()
    expect((await loadDocuments()).map((d) => d.name)).toEqual(['A2'])
  })

  it('stores large documents that would not fit localStorage', async () => {
    const doc = createBlankDocument('resume', 'Photo')
    if (doc.kind !== 'resume') throw new Error()
    const big = { ...doc, data: { ...doc.data, personalInfo: { ...doc.data.personalInfo, photo: `data:image/png;base64,${'A'.repeat(8 * 1024 * 1024)}` } } }
    await saveDocuments([big])
    __resetDocumentStorageForTests()
    const [loaded] = await loadDocuments()
    expect(loaded.kind === 'resume' && loaded.data.personalInfo.photo?.length).toBe(`data:image/png;base64,${'A'.repeat(8 * 1024 * 1024)}`.length)
  })

  it('migrates documents from localStorage once, then drops the old copy', async () => {
    const legacy = [createBlankDocument('resume', 'Viejo')]
    local.set('cvify-documents', JSON.stringify(legacy))
    expect((await loadDocuments()).map((d) => d.name)).toEqual(['Viejo'])
    expect(local.has('cvify-documents')).toBe(false)
    __resetDocumentStorageForTests()
    expect((await loadDocuments()).map((d) => d.name)).toEqual(['Viejo'])
  })

  it('serialises writes so the last one wins', async () => {
    const doc = createBlankDocument('resume', 'v0')
    const writes = [1, 2, 3, 4, 5].map((i) => saveDocuments([{ ...doc, name: `v${i}` }]))
    await Promise.all(writes)
    __resetDocumentStorageForTests()
    expect((await loadDocuments())[0].name).toBe('v5')
  })
})

describe('document storage (no IndexedDB)', () => {
  it('falls back to localStorage', async () => {
    delete (globalThis as { indexedDB?: unknown }).indexedDB
    __resetDocumentStorageForTests()
    await saveDocuments([createBlankDocument('resume', 'Local')])
    expect(local.has('cvify-documents')).toBe(true)
    __resetDocumentStorageForTests()
    expect((await loadDocuments()).map((d) => d.name)).toEqual(['Local'])
  })
})

describe('pending snapshot (written synchronously on pagehide)', () => {
  it('is returned once and then cleared', () => {
    const doc = createBlankDocument('resume', 'Pendiente')
    savePendingDocument(doc)
    expect(takePendingDocument()?.name).toBe('Pendiente')
    expect(takePendingDocument()).toBeNull()
  })

  it('can be cleared after a normal save, and ignores corrupt data', () => {
    savePendingDocument(createBlankDocument('resume', 'X'))
    clearPendingDocument()
    expect(takePendingDocument()).toBeNull()
    local.set('cvify-pending-document', '{not json')
    expect(takePendingDocument()).toBeNull()
  })
})
