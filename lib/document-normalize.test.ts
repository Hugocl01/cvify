import { describe, it, expect } from 'vitest'
import { normalizeDocument, createBlankDocument, isUntouchedDocument, normalizeResumeData, normalizeSectionOrder, defaultResumeData } from './document-normalize'

describe('normalizeDocument', () => {
  it('treats a document with no `kind` field as a resume (the pre-cover-letter shape)', () => {
    const raw = {
      id: 'doc-1',
      name: 'Mi CV',
      data: { personalInfo: { fullName: 'Ana Pérez' }, experiences: [], skills: ['TS'] },
      settings: { template: 'linkedin', primaryColor: '#0A66C2' },
      updatedAt: 1000,
    }
    const doc = normalizeDocument(raw)
    expect(doc?.kind).toBe('resume')
    if (doc?.kind !== 'resume') throw new Error('expected a resume')
    expect(doc.data.personalInfo.fullName).toBe('Ana Pérez')
    expect(doc.data.skills).toEqual(['TS'])
    // Fields that didn't exist yet on this historical shape get filled in, not dropped.
    expect(doc.data.customSections).toEqual([])
    expect(doc.data.sectionOrder).toEqual(['experience', 'education', 'skills', 'languages', 'certifications', 'projects', 'custom'])
    expect(doc.settings.contentLanguage).toBe('es')
    expect(doc.settings.fontScale).toBe(100)
  })

  it('fills in missing personalInfo/customSections/sectionOrder from an even older shape without losing existing data', () => {
    const raw = {
      id: 'doc-2',
      name: 'CV viejo',
      data: {
        personalInfo: { fullName: 'Juan', email: 'juan@example.com' },
        experiences: [{ id: 'e1', company: 'Acme', position: 'Dev', startDate: '2020-01', endDate: '', description: '' }],
        // no customSections, no sectionOrder — shape predates both fields
      },
      settings: { template: 'classic', primaryColor: '#000000', fontFamily: 'sans', fontScale: 100, lineHeight: 1.5 },
    }
    const doc = normalizeDocument(raw)
    expect(doc?.kind).toBe('resume')
    if (doc?.kind !== 'resume') throw new Error('expected a resume')
    expect(doc.data.personalInfo.fullName).toBe('Juan')
    expect(doc.data.personalInfo.email).toBe('juan@example.com')
    expect(doc.data.experiences).toHaveLength(1)
    expect(doc.data.customSections).toEqual([])
    expect(doc.data.sectionOrder.length).toBe(7) // the six built-ins plus `custom`
  })

  it('normalizes a document explicitly tagged as a cover letter', () => {
    const raw = {
      id: 'doc-3',
      kind: 'cover-letter',
      name: 'Carta para Acme',
      data: { recipient: { companyName: 'Acme' }, greeting: 'Estimado equipo,' },
      settings: { template: 'minimal' },
    }
    const doc = normalizeDocument(raw)
    expect(doc?.kind).toBe('cover-letter')
    if (doc?.kind !== 'cover-letter') throw new Error('expected a cover letter')
    expect(doc.data.recipient.companyName).toBe('Acme')
    expect(doc.data.greeting).toBe('Estimado equipo,')
    // Fields the caller didn't supply still come back well-shaped.
    expect(doc.data.bodyParagraphs).toHaveLength(1)
    expect(doc.data.bodyParagraphs[0].text).toBe('')
    expect(doc.data.recipient.role).toBe('')
  })

  it('returns null for an entry with no id, so the load loop can skip just that one', () => {
    expect(normalizeDocument({ name: 'sin id', data: {}, settings: {} })).toBeNull()
    expect(normalizeDocument(null)).toBeNull()
    expect(normalizeDocument('not an object')).toBeNull()
    expect(normalizeDocument(42)).toBeNull()
  })

  it('never crashes on a document whose data/settings are missing entirely', () => {
    expect(() => normalizeDocument({ id: 'doc-4', name: 'CV vacío' })).not.toThrow()
    const doc = normalizeDocument({ id: 'doc-4', name: 'CV vacío' })
    expect(doc?.kind).toBe('resume')
  })

  it('never crashes on a cover letter whose data/settings are missing entirely', () => {
    const doc = normalizeDocument({ id: 'doc-5', kind: 'cover-letter', name: 'Carta vacía' })
    expect(doc?.kind).toBe('cover-letter')
    if (doc?.kind !== 'cover-letter') throw new Error('expected a cover letter')
    expect(doc.data.bodyParagraphs).toHaveLength(1)
    expect(doc.data.recipient).toEqual({ companyName: '', hiringManagerName: '', role: '', address: '' })
  })

  it('upgrades the pre-object bodyParagraphs shape (string[]) to {id, text}[] with stable, distinct ids', () => {
    const raw = {
      id: 'doc-6',
      kind: 'cover-letter',
      name: 'Carta antigua',
      data: { bodyParagraphs: ['Primer párrafo.', 'Segundo párrafo.'] },
    }
    const doc = normalizeDocument(raw)
    if (doc?.kind !== 'cover-letter') throw new Error('expected a cover letter')
    expect(doc.data.bodyParagraphs.map((p) => p.text)).toEqual(['Primer párrafo.', 'Segundo párrafo.'])
    const ids = doc.data.bodyParagraphs.map((p) => p.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('defaults a non-string name and a missing updatedAt instead of crashing', () => {
    const doc = normalizeDocument({ id: 'doc-7', name: 42 })
    expect(doc?.name).toBe('')
    expect(typeof doc?.updatedAt).toBe('number')
  })

  it('preserves an explicit updatedAt instead of overwriting it with "now"', () => {
    const doc = normalizeDocument({ id: 'doc-8', name: 'CV con fecha', updatedAt: 123456 })
    expect(doc?.updatedAt).toBe(123456)
  })
})

describe('createBlankDocument', () => {
  it('creates a blank resume with default data/settings and a fresh id', () => {
    const doc = createBlankDocument('resume', 'Mi CV')
    expect(doc.kind).toBe('resume')
    expect(doc.name).toBe('Mi CV')
    expect(doc.id).toBeTruthy()
    if (doc.kind !== 'resume') throw new Error('expected a resume')
    expect(doc.data.experiences).toEqual([])
    expect(doc.settings.template).toBe('linkedin')
  })

  it('creates a blank cover letter with default data/settings and a fresh id', () => {
    const doc = createBlankDocument('cover-letter', 'Mi carta')
    expect(doc.kind).toBe('cover-letter')
    if (doc.kind !== 'cover-letter') throw new Error('expected a cover letter')
    expect(doc.data.bodyParagraphs).toHaveLength(1)
    expect(doc.data.recipient.companyName).toBe('')
  })

  it('gives each call its own id, never reusing one across documents', () => {
    const a = createBlankDocument('resume', 'A')
    const b = createBlankDocument('resume', 'B')
    expect(a.id).not.toBe(b.id)
  })
})

describe('section order', () => {
  it('appends `custom` to documents saved before it existed, so nothing moves', () => {
    const data = normalizeResumeData({ sectionOrder: ['skills', 'experience', 'education', 'languages', 'certifications', 'projects'] })
    expect(data.sectionOrder).toEqual(['skills', 'experience', 'education', 'languages', 'certifications', 'projects', 'custom'])
  })

  it('keeps `custom` where the user put it', () => {
    expect(normalizeSectionOrder(['custom', 'experience', 'skills']).slice(0, 3)).toEqual(['custom', 'experience', 'skills'])
  })

  it('drops unknown entries and repeats, and falls back to the default for nonsense', () => {
    expect(normalizeSectionOrder(['experience', 'experience', 'banana', 'custom', 'custom'])).toEqual(['experience', 'custom'])
    expect(normalizeSectionOrder(undefined)).toEqual(defaultResumeData.sectionOrder)
    expect(normalizeSectionOrder([])).toEqual(defaultResumeData.sectionOrder)
  })
})

describe('normalizeResumeData keeps the list sections well-formed', () => {
  it('replaces anything that is not a list with an empty one', () => {
    const data = normalizeResumeData({ experiences: 'roto', education: { 0: 'x' }, skills: 7, languages: null, certifications: 'x', projects: true, customSections: 'x' })
    expect(data.experiences).toEqual([])
    expect(data.education).toEqual([])
    expect(data.skills).toEqual([])
    expect(data.languages).toEqual([])
    expect(data.certifications).toEqual([])
    expect(data.projects).toEqual([])
    expect(data.customSections).toEqual([])
  })

  it('drops entries a template could not read fields from', () => {
    const experience = { id: 'e1', company: 'Acme', position: 'Dev', startDate: '', endDate: '', description: '' }
    const data = normalizeResumeData({ experiences: [null, 5, 'x', [experience], experience], skills: ['TS', 3, null, 'React'] })
    expect(data.experiences).toEqual([experience])
    expect(data.skills).toEqual(['TS', 'React'])
  })

  it('falls back to an empty summary when it is not text', () => {
    expect(normalizeResumeData({ summary: { evil: true } }).summary).toBe('')
    expect(normalizeResumeData({ summary: 'Hola' }).summary).toBe('Hola')
  })

  it('leaves well-formed data untouched', () => {
    const experience = { id: 'e1', company: 'Acme', position: 'Dev', startDate: '2020-01', endDate: '', description: 'x' }
    const data = normalizeResumeData({ summary: 'Resumen', experiences: [experience], skills: ['TS'] })
    expect(data.experiences).toEqual([experience])
    expect(data.skills).toEqual(['TS'])
    expect(data.summary).toBe('Resumen')
  })
})

describe('isUntouchedDocument', () => {
  it('is true for a new document of either kind, also after a round trip through storage', () => {
    for (const kind of ['resume', 'cover-letter'] as const) {
      const blank = createBlankDocument(kind, 'Nuevo')
      expect(isUntouchedDocument(blank)).toBe(true)
      expect(isUntouchedDocument(normalizeDocument(JSON.parse(JSON.stringify(blank)))!)).toBe(true)
    }
  })

  it('is false as soon as something is written', () => {
    const resume = createBlankDocument('resume', 'CV')
    if (resume.kind !== 'resume') throw new Error()
    expect(isUntouchedDocument({ ...resume, data: { ...resume.data, personalInfo: { ...resume.data.personalInfo, fullName: 'Ana' } } })).toBe(false)
    expect(isUntouchedDocument({ ...resume, data: { ...resume.data, skills: ['TS'] } })).toBe(false)

    const letter = createBlankDocument('cover-letter', 'Carta')
    if (letter.kind !== 'cover-letter') throw new Error()
    expect(isUntouchedDocument({ ...letter, data: { ...letter.data, recipient: { ...letter.data.recipient, companyName: 'Acme' } } })).toBe(false)
  })
})
