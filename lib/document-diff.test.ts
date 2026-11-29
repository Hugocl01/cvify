import { describe, expect, it } from 'vitest'
import { defaultCoverLetterData, defaultResumeData } from '@/lib/document-normalize'
import { generateSampleResume } from '@/lib/sample-resume'
import type { ResumeData } from '@/types/resume'
import { countChanges, diffDocuments, diffText } from './document-diff'

const resume = (patch: Partial<ResumeData> = {}): ResumeData => ({ ...defaultResumeData, ...patch })
const exp = (id: string, position: string, description = '') => ({ id, company: 'Acme', position, startDate: '2020', endDate: '', description })
const section = (diff: ReturnType<typeof diffDocuments>, id: string) => diff.find((s) => s.id === id)

describe('diffText', () => {
  it('returns a single same run for equal text and nothing for two empty strings', () => {
    expect(diffText('hola mundo', 'hola mundo')).toEqual([{ type: 'same', text: 'hola mundo' }])
    expect(diffText('', '')).toEqual([])
  })

  it('marks inserted and removed words, merging adjacent runs', () => {
    expect(diffText('Lideré un equipo pequeño', 'Lideré un equipo de 8 personas')).toEqual([
      { type: 'same', text: 'Lideré un equipo ' },
      { type: 'del', text: 'pequeño' },
      { type: 'add', text: 'de 8 personas' },
    ])
  })

  it('groups edits separated only by whitespace into one replacement', () => {
    expect(diffText('Ingeniera de Software', 'Chef Ejecutiva')).toEqual([
      { type: 'del', text: 'Ingeniera de Software' },
      { type: 'add', text: 'Chef Ejecutiva' },
    ])
    // A shared word in between is kept as context.
    expect(diffText('Ingeniera de Software', 'Ejecutiva de Ventas').map((p) => p.type)).toEqual(['del', 'add', 'same', 'del', 'add'])
  })

  it('handles text that only appears on one side', () => {
    expect(diffText('', 'nuevo')).toEqual([{ type: 'add', text: 'nuevo' }])
    expect(diffText('viejo', '')).toEqual([{ type: 'del', text: 'viejo' }])
  })

  it('falls back to a wholesale replacement for very long text', () => {
    const long = (word: string) => Array.from({ length: 800 }, (_, i) => `${word}${i}`).join(' ')
    expect(diffText(long('a'), long('b')).map((p) => p.type)).toEqual(['del', 'add'])
  })
})

describe('diffDocuments', () => {
  it('finds no changes between identical documents', () => {
    const sample = generateSampleResume('es')
    expect(diffDocuments(sample, structuredClone(sample))).toEqual([])
  })

  it('reports plain fields that changed in personal info and summary', () => {
    const before = resume({ summary: 'Desarrolladora web' })
    const after = resume({ summary: 'Desarrolladora web senior', personalInfo: { ...before.personalInfo, fullName: 'Ana Ruiz' } })
    const diff = diffDocuments(before, after)
    expect(section(diff, 'personalInfo')?.entries[0].fields.map((f) => f.field)).toEqual(['fullName'])
    expect(section(diff, 'summary')?.entries[0].fields[0]).toMatchObject({ before: 'Desarrolladora web', after: 'Desarrolladora web senior' })
  })

  it('pairs list items by id: edits are changes, not a removal plus an addition', () => {
    const before = resume({ experiences: [exp('1', 'Frontend', 'React'), exp('2', 'Backend')] })
    const after = resume({ experiences: [exp('1', 'Frontend', 'React y Next.js'), exp('3', 'DevOps')] })
    const entries = section(diffDocuments(before, after), 'experiences')!.entries
    expect(entries.map((e) => [e.status, e.label])).toEqual([
      ['changed', 'Frontend · Acme'],
      ['added', 'DevOps · Acme'],
      ['removed', 'Backend · Acme'],
    ])
    expect(entries[0].fields.map((f) => f.field)).toEqual(['description'])
  })

  it('pairs items with new ids by their label (e.g. re-imported data)', () => {
    const before = resume({ experiences: [exp('1', 'Frontend', 'a')] })
    const after = resume({ experiences: [exp('9', 'Frontend', 'b')] })
    const entries = section(diffDocuments(before, after), 'experiences')!.entries
    expect(entries.map((e) => e.status)).toEqual(['changed'])
  })

  it('detects reordering without content changes', () => {
    const items = [exp('1', 'A'), exp('2', 'B')]
    const diff = diffDocuments(resume({ experiences: items }), resume({ experiences: [items[1], items[0]] }))
    expect(section(diff, 'experiences')).toEqual({ id: 'experiences', title: undefined, reordered: true, entries: [] })
  })

  it('diffs skills as a set, ignoring case', () => {
    const diff = diffDocuments(resume({ skills: ['React', 'CSS'] }), resume({ skills: ['react', 'TypeScript'] }))
    expect(section(diff, 'skills')!.entries.map((e) => [e.status, e.label])).toEqual([
      ['added', 'TypeScript'],
      ['removed', 'CSS'],
    ])
  })

  it('handles custom sections being added, removed, renamed and edited', () => {
    const item = { id: 'i1', title: 'Premio', subtitle: '', date: '2022', description: '' }
    const before = resume({
      customSections: [
        { id: 's1', title: 'Premios', items: [item] },
        { id: 's2', title: 'Voluntariado', items: [] },
      ],
    })
    const after = resume({
      customSections: [
        { id: 's1', title: 'Reconocimientos', items: [{ ...item, date: '2023' }] },
        { id: 's3', title: 'Publicaciones', items: [] },
      ],
    })
    const custom = diffDocuments(before, after).filter((s) => s.id === 'customSection')
    expect(custom.map((s) => [s.title, s.status])).toEqual([
      ['Reconocimientos', undefined],
      ['Publicaciones', 'added'],
      ['Voluntariado', 'removed'],
    ])
    expect(custom[0].entries.map((e) => e.fields.map((f) => f.field))).toEqual([['sectionTitle'], ['date']])
  })

  it('notes a change in section order', () => {
    const order = defaultResumeData.sectionOrder
    const diff = diffDocuments(resume(), resume({ sectionOrder: [...order].reverse() }))
    expect(section(diff, 'sectionOrder')).toEqual({ id: 'sectionOrder', reordered: true, entries: [] })
  })

  it('diffs cover letters by recipient, fields and paragraphs', () => {
    const before = { ...defaultCoverLetterData, greeting: 'Hola,', bodyParagraphs: [{ id: 'p1', text: 'Me interesa el puesto.' }] }
    const after = {
      ...before,
      recipient: { ...before.recipient, companyName: 'Acme' },
      bodyParagraphs: [{ id: 'p1', text: 'Me interesa mucho el puesto.' }, { id: 'p2', text: 'Gracias.' }],
    }
    const diff = diffDocuments(before, after)
    expect(diff.map((s) => s.id)).toEqual(['recipient', 'bodyParagraphs'])
    expect(section(diff, 'bodyParagraphs')!.entries.map((e) => e.status)).toEqual(['changed', 'added'])
  })

  it('compares nothing across document kinds', () => {
    expect(diffDocuments(defaultResumeData, defaultCoverLetterData)).toEqual([])
  })
})

describe('countChanges', () => {
  it('counts items, plain fields, whole sections and reorders', () => {
    const before = resume({ summary: 'a', skills: ['CSS'], experiences: [exp('1', 'A'), exp('2', 'B')] })
    const after = resume({
      summary: 'b',
      personalInfo: { ...before.personalInfo, fullName: 'X', email: 'x@y.z' },
      skills: ['CSS', 'Go'],
      experiences: [exp('2', 'B')],
      customSections: [{ id: 's', title: 'Premios', items: [] }],
    })
    expect(countChanges(diffDocuments(before, after))).toEqual({ added: 2, removed: 1, changed: 3 })
  })
})

describe('diffDocuments — photo', () => {
  const PHOTO_A = 'data:image/jpeg;base64,AAAA'
  const PHOTO_B = 'data:image/jpeg;base64,BBBB'
  const withPhoto = (photo: string | null) => resume({ personalInfo: { ...defaultResumeData.personalInfo, photo } })
  const photoField = (diff: ReturnType<typeof diffDocuments>) => section(diff, 'personalInfo')?.entries[0].fields.find((f) => f.field === 'photo')

  it('ignores the photo unless asked to (history snapshots are stored without it)', () => {
    expect(diffDocuments(withPhoto(null), withPhoto(PHOTO_A))).toEqual([])
  })

  it('reports a photo added, removed or replaced, with both images and no text diff', () => {
    expect(photoField(diffDocuments(withPhoto(null), withPhoto(PHOTO_A), { photo: true }))).toMatchObject({ images: { before: null, after: PHOTO_A }, parts: [] })
    expect(photoField(diffDocuments(withPhoto(PHOTO_A), withPhoto(null), { photo: true }))?.images).toEqual({ before: PHOTO_A, after: null })
    expect(photoField(diffDocuments(withPhoto(PHOTO_A), withPhoto(PHOTO_B), { photo: true }))?.images).toEqual({ before: PHOTO_A, after: PHOTO_B })
  })

  it('reports nothing for the same photo, and counts a changed photo as one change', () => {
    expect(diffDocuments(withPhoto(PHOTO_A), withPhoto(PHOTO_A), { photo: true })).toEqual([])
    expect(countChanges(diffDocuments(withPhoto(null), withPhoto(PHOTO_A), { photo: true }))).toEqual({ added: 0, removed: 0, changed: 1 })
  })

  it('compares the photo of cover letters too', () => {
    const letter = (photo: string | null) => ({ ...defaultCoverLetterData, personalInfo: { ...defaultCoverLetterData.personalInfo, photo } })
    expect(photoField(diffDocuments(letter(PHOTO_A), letter(PHOTO_B), { photo: true }))?.images?.after).toBe(PHOTO_B)
  })
})
