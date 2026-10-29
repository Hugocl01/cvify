import { describe, expect, it } from 'vitest'
import { buildBundle, parseBundle, parseBundleFull } from './backup-bundle'
import { createBlankDocument } from './document-normalize'
import { ImportError } from './document-io'

describe('backup bundle', () => {
  it('round-trips every document, whatever its kind', () => {
    const docs = [createBlankDocument('resume', 'CV'), createBlankDocument('cover-letter', 'Carta')]
    const parsed = parseBundle(JSON.stringify(buildBundle(docs)))
    expect(parsed.map((d) => [d.kind, d.name])).toEqual([
      ['resume', 'CV'],
      ['cover-letter', 'Carta'],
    ])
  })

  it('carries applications along and tolerates old backups without them', () => {
    const apps = [{ id: 'a1', company: 'Acme', role: 'Dev', status: 'offer', url: '', date: '2026-01-01', notes: '', resumeId: '', letterId: '', updatedAt: 1 }]
    const full = parseBundleFull(JSON.stringify(buildBundle([createBlankDocument('resume', 'CV')], apps as never)))
    expect(full.applications).toHaveLength(1)
    const old = { app: 'cvify', type: 'bundle', documents: [createBlankDocument('resume', 'CV')] }
    expect(parseBundleFull(JSON.stringify(old)).applications).toEqual([])
  })

  it('accepts a single-document export', () => {
    const single = { app: 'cvify', kind: 'resume', name: 'Solo', data: {}, settings: {} }
    expect(parseBundle(JSON.stringify(single))).toHaveLength(1)
  })

  it('rejects files that are not CVify backups', () => {
    expect(() => parseBundle('not json')).toThrow(ImportError)
    expect(() => parseBundle('{"app":"other"}')).toThrow(ImportError)
    expect(() => parseBundle('{"app":"cvify","type":"bundle","documents":[]}')).toThrow(ImportError)
  })

  it('skips unreadable entries but keeps the rest', () => {
    const good = createBlankDocument('resume', 'Bien')
    const text = JSON.stringify({ app: 'cvify', type: 'bundle', documents: [null, { no: 'id' }, good] })
    expect(parseBundle(text)).toHaveLength(1)
  })
})
