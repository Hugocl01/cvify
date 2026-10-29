import { describe, expect, it } from 'vitest'
import { convertJsonResume, isJsonResume } from './import-json-resume'

const resume = {
  basics: {
    name: 'Richard Hendriks', label: 'Programmer', email: 'richard@example.com', phone: '(912) 555-4321', url: 'https://richard.example.com',
    summary: 'Richard hails from Tulsa.', location: { city: 'San Francisco', region: 'CA', countryCode: 'US' },
    profiles: [{ network: 'LinkedIn', username: 'richard', url: 'https://linkedin.com/in/richard' }],
  },
  work: [{ name: 'Pied Piper', position: 'CEO/President', startDate: '2013-12-01', summary: 'Pied Piper is a startup.', highlights: ['Build an algorithm', 'Won TechCrunch'] }],
  education: [{ institution: 'University of Oklahoma', area: 'Information Technology', studyType: 'Bachelor', startDate: '2011-06-01', endDate: '2014-01-01' }],
  skills: [{ name: 'Web Development', keywords: ['HTML', 'CSS', 'html'] }, { name: 'Compression' }],
  languages: [{ language: 'English', fluency: 'Native speaker' }, { language: 'Spanish', fluency: 'Intermediate' }],
  certificates: [{ name: 'AWS', issuer: 'Amazon', date: '2020-05-10' }],
  projects: [{ name: 'Nucleus', description: 'Compression engine', keywords: ['Go'], url: 'https://n.example.com' }],
  volunteer: [{ organization: 'Code.org', position: 'Mentor', startDate: '2019-01-01', summary: 'Taught kids.' }],
}

describe('JSON Resume import', () => {
  it('recognises the format and ignores CVify exports', () => {
    expect(isJsonResume(resume)).toBe(true)
    expect(isJsonResume({ app: 'cvify', basics: {} })).toBe(false)
    expect(isJsonResume({})).toBe(false)
    expect(isJsonResume(null)).toBe(false)
  })

  it('maps basics, work, education and the rest', () => {
    const { name, data } = convertJsonResume(resume, 'en')
    expect(name).toBe('Richard Hendriks')
    expect(data.personalInfo).toMatchObject({ jobTitle: 'Programmer', location: 'San Francisco, CA, US', linkedin: 'https://linkedin.com/in/richard', website: 'https://richard.example.com' })
    expect(data.experiences[0]).toMatchObject({ company: 'Pied Piper', position: 'CEO/President', startDate: '2013-12', endDate: '' })
    expect(data.experiences[0].description).toBe('Pied Piper is a startup.\n• Build an algorithm\n• Won TechCrunch')
    expect(data.education[0]).toMatchObject({ institution: 'University of Oklahoma', degree: 'Bachelor, Information Technology', startDate: '2011-06', endDate: '2014-01' })
    expect(data.skills).toEqual(['HTML', 'CSS', 'Compression'])
    expect(data.languages.map((l) => [l.name, l.level])).toEqual([['English', 'Nativo'], ['Spanish', 'B1']])
    expect(data.certifications[0]).toMatchObject({ name: 'AWS', date: '2020-05' })
    expect(data.projects[0]).toMatchObject({ name: 'Nucleus', technologies: ['Go'] })
    expect(data.customSections[0]).toMatchObject({ title: 'Volunteering' })
    expect(data.customSections[0].items[0]).toMatchObject({ title: 'Mentor', subtitle: 'Code.org', date: '2019-01' })
  })

  it('survives a nearly empty file', () => {
    const { data } = convertJsonResume({ basics: {} })
    expect(data.experiences).toEqual([])
    expect(data.sectionOrder.length).toBeGreaterThan(0)
  })
})
