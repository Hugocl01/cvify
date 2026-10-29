import { describe, expect, it } from 'vitest'
import { buildShareFragment, MAX_FRAGMENT_CHARS, parseShareFragment } from './share-link'
import { defaultResumeData, defaultResumeSettings, normalizeDocument, normalizeResumeSettings } from './document-normalize'
import { compressToEncodedURIComponent } from 'lz-string'
import { parseBundle } from './backup-bundle'

const hostile = {
  app: 'cvify',
  kind: 'resume',
  id: 'x',
  name: 'x',
  data: {
    personalInfo: { fullName: 'Mala Persona', photo: 'https://tracker.example/pixel.gif' },
    projects: [{ id: 'p', name: 'Proyecto', description: '', url: 'javascript:alert(document.domain)', technologies: [] }],
  },
  settings: { template: '../../etc/passwd', primaryColor: 'url(https://evil.example/c)', fontScale: 99999, lineHeight: -4, spacing: 1e9, contentLanguage: 'fr', fontFamily: 'comic', pageBreaks: ['experience', '__proto__'] },
}

describe('documents from strangers are made safe on the way in', () => {
  it('normalizeDocument neutralises hostile photo and settings', () => {
    const doc = normalizeDocument(hostile)
    if (doc?.kind !== 'resume') throw new Error('expected a resume')
    expect(doc.data.personalInfo.photo).toBeNull()
    expect(doc.settings).toMatchObject({
      template: defaultResumeSettings.template,
      primaryColor: defaultResumeSettings.primaryColor,
      fontScale: 150,
      lineHeight: 1,
      spacing: 130,
      contentLanguage: 'es',
      fontFamily: 'sans',
      pageBreaks: ['experience'],
    })
  })

  it('the same holds for a share link carrying that payload', () => {
    const doc = parseShareFragment(compressToEncodedURIComponent(JSON.stringify(hostile)))
    if (doc?.kind !== 'resume') throw new Error('expected a resume')
    expect(doc.data.personalInfo.photo).toBeNull()
    expect(doc.settings.primaryColor).toBe(defaultResumeSettings.primaryColor)
  })

  it('and for a backup file', () => {
    const [doc] = parseBundle(JSON.stringify({ app: 'cvify', type: 'bundle', documents: [hostile] }))
    if (doc.kind !== 'resume') throw new Error('expected a resume')
    expect(doc.data.personalInfo.photo).toBeNull()
  })

  it('a legitimate inline photo and colour survive', () => {
    const photo = 'data:image/jpeg;base64,/9j/4AAQSkZJRg=='
    const doc = normalizeDocument({ ...hostile, data: { personalInfo: { photo } }, settings: { primaryColor: '#059669', template: 'nordic' } })
    if (doc?.kind !== 'resume') throw new Error('expected a resume')
    expect(doc.data.personalInfo.photo).toBe(photo)
    expect(doc.settings).toMatchObject({ primaryColor: '#059669', template: 'nordic' })
  })

  it('cover letters get the same treatment', () => {
    const doc = normalizeDocument({ kind: 'cover-letter', id: 'c', name: 'c', data: { personalInfo: { photo: 'javascript:alert(1)' } }, settings: { primaryColor: 'red' } })
    if (doc?.kind !== 'cover-letter') throw new Error('expected a letter')
    expect(doc.data.personalInfo.photo).toBeNull()
    expect(doc.settings.primaryColor).toBe(defaultResumeSettings.primaryColor)
  })

  it('normalizeResumeSettings is idempotent on already-valid settings', () => {
    expect(normalizeResumeSettings(defaultResumeSettings)).toEqual(defaultResumeSettings)
  })
})

describe('share fragment size limits', () => {
  it('refuses an absurdly long fragment without trying to decompress it', () => {
    expect(parseShareFragment('A'.repeat(MAX_FRAGMENT_CHARS + 1))).toBeNull()
  })

  it('refuses a small fragment that would expand into a huge document', () => {
    // Highly repetitive text compresses to almost nothing: the classic decompression bomb.
    const bomb = compressToEncodedURIComponent('{"app":"cvify","pad":"' + 'a'.repeat(600_000) + '"}')
    expect(bomb.length).toBeLessThan(MAX_FRAGMENT_CHARS)
    const start = performance.now()
    expect(parseShareFragment(bomb, 100_000)).toBeNull()
    expect(performance.now() - start).toBeLessThan(500)
  })

  it('still reads a normal link', () => {
    const doc = parseShareFragment(buildShareFragment('resume', defaultResumeData, defaultResumeSettings, false))
    expect(doc?.kind).toBe('resume')
  })
})
