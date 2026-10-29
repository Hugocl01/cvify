import { describe, it, expect } from 'vitest'
import { buildShareFragment, compactForShare, parseShareFragment } from './share-link'
import { generateSampleResume } from './sample-resume'
import { defaultResumeData, defaultResumeSettings, defaultCoverLetterData, defaultCoverLetterSettings } from './document-normalize'

describe('share-link', () => {
  it('round-trips a resume through build + parse', () => {
    const data = { ...defaultResumeData, personalInfo: { ...defaultResumeData.personalInfo, fullName: 'Ana Pérez' } }
    const fragment = buildShareFragment('resume', data, defaultResumeSettings, false)
    const doc = parseShareFragment(fragment)
    expect(doc?.kind).toBe('resume')
    if (doc?.kind !== 'resume') throw new Error('expected a resume')
    expect(doc.data.personalInfo.fullName).toBe('Ana Pérez')
  })

  it('round-trips a cover letter through build + parse', () => {
    const data = { ...defaultCoverLetterData, greeting: 'Estimado equipo,' }
    const fragment = buildShareFragment('cover-letter', data, defaultCoverLetterSettings, false)
    const doc = parseShareFragment(fragment)
    expect(doc?.kind).toBe('cover-letter')
    if (doc?.kind !== 'cover-letter') throw new Error('expected a cover letter')
    expect(doc.data.greeting).toBe('Estimado equipo,')
  })

  it('strips the photo by default, keeps it when includePhoto is true', () => {
    const data = { ...defaultResumeData, personalInfo: { ...defaultResumeData.personalInfo, photo: 'data:image/png;base64,AAAA' } }

    const withoutPhoto = parseShareFragment(buildShareFragment('resume', data, defaultResumeSettings, false))
    expect(withoutPhoto?.kind === 'resume' && withoutPhoto.data.personalInfo.photo).toBeNull()

    const withPhoto = parseShareFragment(buildShareFragment('resume', data, defaultResumeSettings, true))
    expect(withPhoto?.kind === 'resume' && withPhoto.data.personalInfo.photo).toBe('data:image/png;base64,AAAA')
  })

  it('returns null for garbage, empty, or non-CVify input instead of throwing', () => {
    expect(parseShareFragment('')).toBeNull()
    expect(parseShareFragment('not-a-real-compressed-fragment')).toBeNull()
    expect(() => parseShareFragment('%%%invalid%%%')).not.toThrow()
  })

  it('compacts empty fields without changing what the recipient sees', () => {
    const data = generateSampleResume('es')
    const noEmpties = buildShareFragment('resume', data, defaultResumeSettings, false)
    const verbose = JSON.stringify({ data, settings: defaultResumeSettings }).length
    expect(compactForShare(data)).not.toBe(data)

    const doc = parseShareFragment(noEmpties)
    if (doc?.kind !== 'resume') throw new Error('expected a resume')
    // Same content after normalization, including every field inside each experience.
    expect(doc.data.experiences).toEqual(data.experiences)
    expect(doc.data.summary).toBe(data.summary)
    expect(doc.settings.template).toBe(defaultResumeSettings.template)
    expect(noEmpties.length).toBeLessThan(verbose)
  })

  it('leaves empty fields inside list items alone (templates read them unguarded)', () => {
    const data = { ...defaultResumeData, experiences: [{ id: 'x', company: 'Acme', position: '', startDate: '', endDate: '', description: '' }] }
    const doc = parseShareFragment(buildShareFragment('resume', data, defaultResumeSettings, false))
    if (doc?.kind !== 'resume') throw new Error('expected a resume')
    expect(doc.data.experiences[0]).toEqual(data.experiences[0])
  })
})
