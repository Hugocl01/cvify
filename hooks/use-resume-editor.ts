'use client'

import { useCallback } from 'react'
import type { useDocumentStore } from './use-document-store'
import { generateSampleResume } from '@/lib/sample-resume'
import { duplicateItem } from '@/lib/utils'
import type {
  ResumeData,
  ResumeSettings,
  Experience,
  Education,
  Language,
  Certification,
  Project,
  SectionOrderItem,
} from '@/types/resume'
import type { ResumeDocument } from '@/types/document'

/**
 * Resume-specific field mutators, layered on top of the generic
 * `useDocumentStore`. Everything document-level (switch/create/duplicate/
 * rename/delete/import) is forwarded as-is; this hook only owns the shape of
 * `data`/`settings` for the *active resume* and how each field within it is
 * edited.
 *
 * Takes an already-mounted `useDocumentStore()` instance rather than creating
 * its own — the store must be a singleton per editor screen (see
 * `components/document/editor-screen.tsx`), since two independent instances
 * would each run their own load/debounced-save effects against the same
 * localStorage key.
 */
export function useResumeEditor(store: ReturnType<typeof useDocumentStore>) {
  const data = store.activeData as ResumeData
  const settings = store.activeSettings as ResumeSettings
  const setData = store.setActiveData as (updater: (prev: ResumeData) => ResumeData) => void
  const setSettings = store.setActiveSettings as (updater: (prev: ResumeSettings) => ResumeSettings) => void

  // Personal Info handlers
  const updatePersonalInfo = useCallback((field: keyof ResumeData['personalInfo'], value: string | null) => {
    setData(prev => ({
      ...prev,
      personalInfo: {
        ...prev.personalInfo,
        [field]: value,
      },
    }))
  }, [setData])

  const updateSummary = useCallback((value: string) => {
    setData(prev => ({ ...prev, summary: value }))
  }, [setData])

  // Experience handlers
  const addExperience = useCallback(() => {
    const newExperience: Experience = {
      id: crypto.randomUUID(),
      company: '',
      position: '',
      startDate: '',
      endDate: '',
      description: '',
    }
    setData(prev => ({
      ...prev,
      experiences: [...prev.experiences, newExperience],
    }))
  }, [setData])

  const updateExperience = useCallback((id: string, field: keyof Experience, value: string) => {
    setData(prev => ({
      ...prev,
      experiences: prev.experiences.map(exp =>
        exp.id === id ? { ...exp, [field]: value } : exp
      ),
    }))
  }, [setData])

  const removeExperience = useCallback((id: string) => {
    setData(prev => ({
      ...prev,
      experiences: prev.experiences.filter(exp => exp.id !== id),
    }))
  }, [setData])

  const reorderExperiences = useCallback((experiences: Experience[]) => {
    setData(prev => ({ ...prev, experiences }))
  }, [setData])

  const duplicateExperience = useCallback((id: string) => {
    setData(prev => ({ ...prev, experiences: duplicateItem(prev.experiences, id) }))
  }, [setData])

  // Education handlers
  const addEducation = useCallback(() => {
    const newEducation: Education = {
      id: crypto.randomUUID(),
      institution: '',
      degree: '',
      startDate: '',
      endDate: '',
      description: '',
    }
    setData(prev => ({
      ...prev,
      education: [...prev.education, newEducation],
    }))
  }, [setData])

  const updateEducation = useCallback((id: string, field: keyof Education, value: string) => {
    setData(prev => ({
      ...prev,
      education: prev.education.map(edu =>
        edu.id === id ? { ...edu, [field]: value } : edu
      ),
    }))
  }, [setData])

  const removeEducation = useCallback((id: string) => {
    setData(prev => ({
      ...prev,
      education: prev.education.filter(edu => edu.id !== id),
    }))
  }, [setData])

  const reorderEducation = useCallback((education: Education[]) => {
    setData(prev => ({ ...prev, education }))
  }, [setData])

  const duplicateEducation = useCallback((id: string) => {
    setData(prev => ({ ...prev, education: duplicateItem(prev.education, id) }))
  }, [setData])

  // Skills handlers
  const addSkill = useCallback((skill: string) => {
    const trimmed = skill.trim()
    if (!trimmed) return
    setData(prev =>
      prev.skills.some(s => s.toLowerCase() === trimmed.toLowerCase())
        ? prev
        : { ...prev, skills: [...prev.skills, trimmed] }
    )
  }, [setData])

  const removeSkill = useCallback((skill: string) => {
    setData(prev => ({
      ...prev,
      skills: prev.skills.filter(s => s !== skill),
    }))
  }, [setData])

  // Language handlers
  const addLanguage = useCallback(() => {
    const newLanguage: Language = {
      id: crypto.randomUUID(),
      name: '',
      level: 'B1',
    }
    setData(prev => ({
      ...prev,
      languages: [...prev.languages, newLanguage],
    }))
  }, [setData])

  const updateLanguage = useCallback((id: string, field: keyof Language, value: string) => {
    setData(prev => ({
      ...prev,
      languages: prev.languages.map(lang =>
        lang.id === id ? { ...lang, [field]: value } : lang
      ),
    }))
  }, [setData])

  const removeLanguage = useCallback((id: string) => {
    setData(prev => ({
      ...prev,
      languages: prev.languages.filter(lang => lang.id !== id),
    }))
  }, [setData])

  const reorderLanguages = useCallback((languages: Language[]) => {
    setData(prev => ({ ...prev, languages }))
  }, [setData])

  // Certification handlers
  const addCertification = useCallback(() => {
    const newCert: Certification = {
      id: crypto.randomUUID(),
      name: '',
      issuer: '',
      date: '',
      url: '',
    }
    setData(prev => ({
      ...prev,
      certifications: [...prev.certifications, newCert],
    }))
  }, [setData])

  const updateCertification = useCallback((id: string, field: keyof Certification, value: string) => {
    setData(prev => ({
      ...prev,
      certifications: prev.certifications.map(cert =>
        cert.id === id ? { ...cert, [field]: value } : cert
      ),
    }))
  }, [setData])

  const removeCertification = useCallback((id: string) => {
    setData(prev => ({
      ...prev,
      certifications: prev.certifications.filter(cert => cert.id !== id),
    }))
  }, [setData])

  const reorderCertifications = useCallback((certifications: Certification[]) => {
    setData(prev => ({ ...prev, certifications }))
  }, [setData])

  // Project handlers
  const addProject = useCallback(() => {
    const newProject: Project = {
      id: crypto.randomUUID(),
      name: '',
      description: '',
      url: '',
      technologies: [],
    }
    setData(prev => ({
      ...prev,
      projects: [...prev.projects, newProject],
    }))
  }, [setData])

  const updateProject = useCallback((id: string, field: keyof Project, value: string | string[]) => {
    setData(prev => ({
      ...prev,
      projects: prev.projects.map(proj =>
        proj.id === id ? { ...proj, [field]: value } : proj
      ),
    }))
  }, [setData])

  const removeProject = useCallback((id: string) => {
    setData(prev => ({
      ...prev,
      projects: prev.projects.filter(proj => proj.id !== id),
    }))
  }, [setData])

  const duplicateProject = useCallback((id: string) => {
    setData(prev => {
      const i = prev.projects.findIndex(p => p.id === id)
      if (i === -1) return prev
      const projects = duplicateItem(prev.projects, id)
      // `technologies` needs its own array, not the one shared with the source project.
      projects[i + 1] = { ...projects[i + 1], technologies: [...projects[i + 1].technologies] }
      return { ...prev, projects }
    })
  }, [setData])

  const reorderProjects = useCallback((projects: Project[]) => {
    setData(prev => ({ ...prev, projects }))
  }, [setData])

  // Custom section handlers
  const addCustomSection = useCallback((title: string = '') => {
    setData(prev => ({
      ...prev,
      customSections: [
        ...prev.customSections,
        { id: crypto.randomUUID(), title, items: [] },
      ],
    }))
  }, [setData])

  const updateCustomSectionTitle = useCallback((id: string, title: string) => {
    setData(prev => ({
      ...prev,
      customSections: prev.customSections.map(s => (s.id === id ? { ...s, title } : s)),
    }))
  }, [setData])

  const removeCustomSection = useCallback((id: string) => {
    setData(prev => ({
      ...prev,
      customSections: prev.customSections.filter(s => s.id !== id),
    }))
  }, [setData])

  const reorderCustomSections = useCallback((customSections: ResumeData['customSections']) => {
    setData(prev => ({ ...prev, customSections }))
  }, [setData])

  const addCustomItem = useCallback((sectionId: string) => {
    setData(prev => ({
      ...prev,
      customSections: prev.customSections.map(s =>
        s.id === sectionId
          ? { ...s, items: [...s.items, { id: crypto.randomUUID(), title: '', subtitle: '', date: '', description: '' }] }
          : s
      ),
    }))
  }, [setData])

  const updateCustomItem = useCallback(
    (sectionId: string, itemId: string, field: keyof ResumeData['customSections'][number]['items'][number], value: string) => {
      setData(prev => ({
        ...prev,
        customSections: prev.customSections.map(s =>
          s.id === sectionId
            ? { ...s, items: s.items.map(it => (it.id === itemId ? { ...it, [field]: value } : it)) }
            : s
        ),
      }))
    },
    [setData],
  )

  const removeCustomItem = useCallback((sectionId: string, itemId: string) => {
    setData(prev => ({
      ...prev,
      customSections: prev.customSections.map(s =>
        s.id === sectionId ? { ...s, items: s.items.filter(it => it.id !== itemId) } : s
      ),
    }))
  }, [setData])

  // Section order handlers
  const reorderSections = useCallback((sectionOrder: SectionOrderItem[]) => {
    setData(prev => ({ ...prev, sectionOrder }))
  }, [setData])

  // Settings handlers
  const updateSettings = useCallback((newSettings: Partial<ResumeSettings>) => {
    setSettings(prev => ({
      ...prev,
      ...newSettings,
    }))
  }, [setSettings])

  const loadSample = useCallback((locale: 'es' | 'en' = 'es') => {
    setData(() => generateSampleResume(locale))
    setSettings(prev => ({ ...prev, contentLanguage: locale }))
  }, [setData, setSettings])

  // The document switcher inside the resume editor only lists/targets resumes —
  // cover letters are a separate document kind, edited in their own screen.
  const resumeDocuments = store.documents.filter((doc): doc is ResumeDocument => doc.kind === 'resume')

  return {
    data,
    settings,
    isLoaded: store.isLoaded,
    documents: resumeDocuments,
    activeId: store.activeId,
    switchDocument: store.switchDocument,
    createDocument: store.createResumeDocument,
    importDocument: store.importDocument,
    duplicateDocument: store.duplicateDocument,
    renameDocument: store.renameDocument,
    deleteDocument: store.deleteDocument,
    undo: store.undo,
    redo: store.redo,
    canUndo: store.canUndo,
    canRedo: store.canRedo,
    loadSample,
    updatePersonalInfo,
    updateSummary,
    addExperience,
    updateExperience,
    removeExperience,
    reorderExperiences,
    duplicateExperience,
    addEducation,
    updateEducation,
    removeEducation,
    reorderEducation,
    duplicateEducation,
    addSkill,
    removeSkill,
    addLanguage,
    updateLanguage,
    removeLanguage,
    reorderLanguages,
    addCertification,
    updateCertification,
    removeCertification,
    reorderCertifications,
    addProject,
    updateProject,
    removeProject,
    duplicateProject,
    reorderProjects,
    reorderSections,
    addCustomSection,
    updateCustomSectionTitle,
    removeCustomSection,
    reorderCustomSections,
    addCustomItem,
    updateCustomItem,
    removeCustomItem,
    updateSettings,
  }
}
