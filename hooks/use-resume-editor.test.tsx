// @vitest-environment jsdom
import { act, cleanup, renderHook, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { resetBrowserStorage } from './test-utils'
import { useDocumentStore } from './use-document-store'
import { useResumeEditor } from './use-resume-editor'

vi.mock('next-intl', async () => (await import('./test-utils')).nextIntlMock())
vi.mock('sonner', async () => (await import('./test-utils')).sonnerMock())

async function mount() {
  const hook = renderHook(() => useResumeEditor(useDocumentStore()))
  await waitFor(() => expect(hook.result.current.isLoaded).toBe(true))
  return hook
}

beforeEach(resetBrowserStorage)
afterEach(cleanup)

describe('list sections', () => {
  it('adds, edits, duplicates and removes an experience', async () => {
    const { result } = await mount()
    act(() => result.current.addExperience())
    const [created] = result.current.data.experiences
    expect(created).toMatchObject({ company: '', position: '', startDate: '', endDate: '' })

    act(() => result.current.updateExperience(created.id, 'company', 'Acme'))
    act(() => result.current.updateExperience(created.id, 'position', 'Ingeniera'))
    expect(result.current.data.experiences[0]).toMatchObject({ company: 'Acme', position: 'Ingeniera' })

    act(() => result.current.duplicateExperience(created.id))
    const [original, copy] = result.current.data.experiences
    expect(copy).toMatchObject({ company: 'Acme', position: 'Ingeniera' })
    expect(copy.id).not.toBe(original.id)

    act(() => result.current.removeExperience(original.id))
    expect(result.current.data.experiences.map((e) => e.id)).toEqual([copy.id])
  })

  it('only changes the entry it is told to', async () => {
    const { result } = await mount()
    act(() => result.current.addExperience())
    act(() => result.current.addExperience())
    const [a, b] = result.current.data.experiences
    act(() => result.current.updateExperience(b.id, 'company', 'Solo B'))
    expect(result.current.data.experiences.map((e) => e.company)).toEqual(['', 'Solo B'])
    expect(a.id).not.toBe(b.id)
  })

  it('keeps the order it is given when reordering', async () => {
    const { result } = await mount()
    act(() => result.current.addEducation())
    act(() => result.current.addEducation())
    const [a, b] = result.current.data.education
    act(() => result.current.reorderEducation([b, a]))
    expect(result.current.data.education.map((e) => e.id)).toEqual([b.id, a.id])
  })

  it('gives a duplicated project its own technologies list', async () => {
    const { result } = await mount()
    act(() => result.current.addProject())
    const [project] = result.current.data.projects
    act(() => result.current.updateProject(project.id, 'technologies', ['React']))
    act(() => result.current.duplicateProject(project.id))

    const [original, copy] = result.current.data.projects
    expect(copy.technologies).toEqual(['React'])
    expect(copy.technologies).not.toBe(original.technologies) // editing one must not edit the other
  })

  it('adds languages and certifications with usable defaults', async () => {
    const { result } = await mount()
    act(() => result.current.addLanguage())
    act(() => result.current.addCertification())
    expect(result.current.data.languages[0]).toMatchObject({ name: '', level: 'B1' })
    expect(result.current.data.certifications[0]).toMatchObject({ name: '', issuer: '' })
    act(() => result.current.removeLanguage(result.current.data.languages[0].id))
    expect(result.current.data.languages).toEqual([])
  })
})

describe('skills', () => {
  it('trims, ignores blanks and ignores repeats in any capitalisation', async () => {
    const { result } = await mount()
    act(() => result.current.addSkill('  TypeScript '))
    act(() => result.current.addSkill('typescript'))
    act(() => result.current.addSkill('   '))
    act(() => result.current.addSkill('React'))
    expect(result.current.data.skills).toEqual(['TypeScript', 'React'])
    act(() => result.current.removeSkill('TypeScript'))
    expect(result.current.data.skills).toEqual(['React'])
  })
})

describe('your own sections', () => {
  it('adds a section with items, edits them and removes them', async () => {
    const { result } = await mount()
    act(() => result.current.addCustomSection('Voluntariado'))
    const [section] = result.current.data.customSections
    expect(section.title).toBe('Voluntariado')

    act(() => result.current.addCustomItem(section.id))
    const [item] = result.current.data.customSections[0].items
    act(() => result.current.updateCustomItem(section.id, item.id, 'title', 'Banco de alimentos'))
    expect(result.current.data.customSections[0].items[0].title).toBe('Banco de alimentos')

    act(() => result.current.updateCustomSectionTitle(section.id, 'Voluntariado y comunidad'))
    expect(result.current.data.customSections[0].title).toBe('Voluntariado y comunidad')

    act(() => result.current.removeCustomItem(section.id, item.id))
    expect(result.current.data.customSections[0].items).toEqual([])
    act(() => result.current.removeCustomSection(section.id))
    expect(result.current.data.customSections).toEqual([])
  })
})

describe('the rest of the document', () => {
  it('edits personal information field by field, including clearing the photo', async () => {
    const { result } = await mount()
    act(() => result.current.updatePersonalInfo('fullName', 'Ana Pérez'))
    act(() => result.current.updatePersonalInfo('photo', 'data:image/png;base64,AAAA'))
    act(() => result.current.updatePersonalInfo('photo', null))
    expect(result.current.data.personalInfo).toMatchObject({ fullName: 'Ana Pérez', photo: null })
  })

  it('reorders the sections', async () => {
    const { result } = await mount()
    act(() => result.current.reorderSections(['skills', 'experience', 'education', 'languages', 'certifications', 'projects', 'custom']))
    expect(result.current.data.sectionOrder[0]).toBe('skills')
  })

  it('merges settings instead of replacing them', async () => {
    const { result } = await mount()
    const before = result.current.settings
    act(() => result.current.updateSettings({ primaryColor: '#059669' }))
    act(() => result.current.updateSettings({ template: 'nordic' }))
    expect(result.current.settings).toMatchObject({ ...before, primaryColor: '#059669', template: 'nordic' })
  })

  it('loads a sample in the chosen language and switches the content language with it', async () => {
    const { result } = await mount()
    act(() => result.current.loadSample('en'))
    expect(result.current.data.personalInfo.fullName).not.toBe('')
    expect(result.current.data.experiences.length).toBeGreaterThan(0)
    expect(result.current.settings.contentLanguage).toBe('en')
  })

  it('lists only the resumes, never the cover letters', async () => {
    const { result } = await mount()
    expect(result.current.documents.every((doc) => doc.kind === 'resume')).toBe(true)
  })

  it('puts every edit on the undo history', async () => {
    const { result } = await mount()
    act(() => result.current.addExperience())
    expect(result.current.canUndo).toBe(true)
    act(() => result.current.undo())
    expect(result.current.data.experiences).toEqual([])
  })
})
