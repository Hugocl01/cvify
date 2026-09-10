'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import type {
  ResumeData,
  ResumeSettings,
  ResumeDocument,
  Experience,
  Education,
  Language,
  Certification,
  Project,
  SectionType
} from '@/types/resume'
import { toast } from 'sonner'
import { generateSampleResume } from '@/lib/sample-resume'

const DOCUMENTS_KEY = 'cvify-documents'
const ACTIVE_ID_KEY = 'cvify-active-id'
// Pre-multi-CV storage keys, kept only to migrate existing users' single resume
const LEGACY_DATA_KEY = 'resume-builder-data'
const LEGACY_SETTINGS_KEY = 'resume-builder-settings'

const defaultResumeData: ResumeData = {
  personalInfo: {
    fullName: '',
    jobTitle: '',
    email: '',
    phone: '',
    location: '',
    website: '',
    linkedin: '',
    photo: null,
  },
  summary: '',
  experiences: [],
  education: [],
  skills: [],
  languages: [],
  certifications: [],
  projects: [],
  customSections: [],
  sectionOrder: ['experience', 'education', 'skills', 'languages', 'certifications', 'projects'],
}

const defaultSettings: ResumeSettings = {
  template: 'linkedin',
  primaryColor: '#0A66C2',
  fontFamily: 'sans',
  fontScale: 100,
  lineHeight: 1.5,
}

function normalizeData(parsed: any): ResumeData {
  return {
    ...defaultResumeData,
    ...parsed,
    personalInfo: { ...defaultResumeData.personalInfo, ...parsed?.personalInfo },
    customSections: Array.isArray(parsed?.customSections) ? parsed.customSections : [],
    sectionOrder: parsed?.sectionOrder || defaultResumeData.sectionOrder,
  }
}

function normalizeSettings(parsed: any): ResumeSettings {
  return { ...defaultSettings, ...parsed }
}

function createBlankDocument(name: string): ResumeDocument {
  return {
    id: crypto.randomUUID(),
    name,
    data: defaultResumeData,
    settings: defaultSettings,
    updatedAt: Date.now(),
  }
}

let storageWarningShown = false

function persistDocuments(docs: ResumeDocument[]) {
  try {
    localStorage.setItem(DOCUMENTS_KEY, JSON.stringify(docs))
    storageWarningShown = false
  } catch (e) {
    // Most likely QuotaExceededError — an inline photo pushed the payload past the
    // browser's localStorage limit. Warn once so the user knows edits aren't saving.
    console.error('No se pudo guardar en localStorage:', e)
    if (!storageWarningShown) {
      storageWarningShown = true
      toast.error('No se pudieron guardar los cambios', {
        description:
          'El almacenamiento del navegador está lleno, probablemente por una foto muy pesada. Quita la foto o exporta el CV para no perder los datos.',
        duration: 10000,
      })
    }
  }
}

export function useResumeStore() {
  const [documents, setDocuments] = useState<ResumeDocument[]>([])
  const [activeId, setActiveId] = useState<string>('')
  const [data, setData] = useState<ResumeData>(defaultResumeData)
  const [settings, setSettings] = useState<ResumeSettings>(defaultSettings)
  const [isLoaded, setIsLoaded] = useState(false)

  // Load documents from localStorage on mount, migrating the old single-resume keys if needed
  useEffect(() => {
    let loaded: ResumeDocument[] = []

    const savedDocuments = localStorage.getItem(DOCUMENTS_KEY)
    if (savedDocuments) {
      try {
        const parsed = JSON.parse(savedDocuments) as ResumeDocument[]
        loaded = parsed.map((doc) => ({
          ...doc,
          data: normalizeData(doc.data),
          settings: normalizeSettings(doc.settings),
        }))
      } catch (e) {
        console.error('Failed to parse saved documents:', e)
      }
    } else {
      const legacyData = localStorage.getItem(LEGACY_DATA_KEY)
      const legacySettings = localStorage.getItem(LEGACY_SETTINGS_KEY)
      if (legacyData || legacySettings) {
        loaded = [
          {
            id: crypto.randomUUID(),
            name: 'Mi CV',
            data: legacyData ? normalizeData(JSON.parse(legacyData)) : defaultResumeData,
            settings: legacySettings ? normalizeSettings(JSON.parse(legacySettings)) : defaultSettings,
            updatedAt: Date.now(),
          },
        ]
        localStorage.removeItem(LEGACY_DATA_KEY)
        localStorage.removeItem(LEGACY_SETTINGS_KEY)
      }
    }

    if (loaded.length === 0) {
      loaded = [createBlankDocument('Mi CV')]
    }

    const savedActiveId = localStorage.getItem(ACTIVE_ID_KEY)
    const active = loaded.find((d) => d.id === savedActiveId) || loaded[0]

    persistDocuments(loaded)
    localStorage.setItem(ACTIVE_ID_KEY, active.id)
    setDocuments(loaded)
    setActiveId(active.id)
    setData(active.data)
    setSettings(active.settings)
    setIsLoaded(true)
  }, [])

  // Save the active document's data/settings, debounced so fast typing doesn't write on every keystroke
  const saveTimeout = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(() => {
    if (!isLoaded || !activeId) return
    if (saveTimeout.current) clearTimeout(saveTimeout.current)
    saveTimeout.current = setTimeout(() => {
      setDocuments((prev) => {
        const next = prev.map((doc) => (doc.id === activeId ? { ...doc, data, settings, updatedAt: Date.now() } : doc))
        persistDocuments(next)
        return next
      })
    }, 400)
    return () => {
      if (saveTimeout.current) clearTimeout(saveTimeout.current)
    }
  }, [data, settings, isLoaded, activeId])

  // Writes any pending edits for the active document immediately, used before switching away from it
  const flushActiveDocument = useCallback(() => {
    if (saveTimeout.current) {
      clearTimeout(saveTimeout.current)
      saveTimeout.current = null
    }
    setDocuments((prev) => {
      const next = prev.map((doc) => (doc.id === activeId ? { ...doc, data, settings, updatedAt: Date.now() } : doc))
      persistDocuments(next)
      return next
    })
  }, [activeId, data, settings])

  // Personal Info handlers
  const updatePersonalInfo = useCallback((field: keyof ResumeData['personalInfo'], value: string | null) => {
    setData(prev => ({
      ...prev,
      personalInfo: {
        ...prev.personalInfo,
        [field]: value,
      },
    }))
  }, [])

  const updateSummary = useCallback((value: string) => {
    setData(prev => ({ ...prev, summary: value }))
  }, [])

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
  }, [])

  const updateExperience = useCallback((id: string, field: keyof Experience, value: string) => {
    setData(prev => ({
      ...prev,
      experiences: prev.experiences.map(exp =>
        exp.id === id ? { ...exp, [field]: value } : exp
      ),
    }))
  }, [])

  const removeExperience = useCallback((id: string) => {
    setData(prev => ({
      ...prev,
      experiences: prev.experiences.filter(exp => exp.id !== id),
    }))
  }, [])

  const reorderExperiences = useCallback((experiences: Experience[]) => {
    setData(prev => ({ ...prev, experiences }))
  }, [])

  const duplicateExperience = useCallback((id: string) => {
    setData(prev => {
      const i = prev.experiences.findIndex(e => e.id === id)
      if (i === -1) return prev
      const experiences = [...prev.experiences]
      experiences.splice(i + 1, 0, { ...experiences[i], id: crypto.randomUUID() })
      return { ...prev, experiences }
    })
  }, [])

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
  }, [])

  const updateEducation = useCallback((id: string, field: keyof Education, value: string) => {
    setData(prev => ({
      ...prev,
      education: prev.education.map(edu =>
        edu.id === id ? { ...edu, [field]: value } : edu
      ),
    }))
  }, [])

  const removeEducation = useCallback((id: string) => {
    setData(prev => ({
      ...prev,
      education: prev.education.filter(edu => edu.id !== id),
    }))
  }, [])

  const reorderEducation = useCallback((education: Education[]) => {
    setData(prev => ({ ...prev, education }))
  }, [])

  const duplicateEducation = useCallback((id: string) => {
    setData(prev => {
      const i = prev.education.findIndex(e => e.id === id)
      if (i === -1) return prev
      const education = [...prev.education]
      education.splice(i + 1, 0, { ...education[i], id: crypto.randomUUID() })
      return { ...prev, education }
    })
  }, [])

  // Skills handlers
  const addSkill = useCallback((skill: string) => {
    const trimmed = skill.trim()
    if (!trimmed) return
    setData(prev =>
      prev.skills.some(s => s.toLowerCase() === trimmed.toLowerCase())
        ? prev
        : { ...prev, skills: [...prev.skills, trimmed] }
    )
  }, [])

  const removeSkill = useCallback((skill: string) => {
    setData(prev => ({
      ...prev,
      skills: prev.skills.filter(s => s !== skill),
    }))
  }, [])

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
  }, [])

  const updateLanguage = useCallback((id: string, field: keyof Language, value: string) => {
    setData(prev => ({
      ...prev,
      languages: prev.languages.map(lang =>
        lang.id === id ? { ...lang, [field]: value } : lang
      ),
    }))
  }, [])

  const removeLanguage = useCallback((id: string) => {
    setData(prev => ({
      ...prev,
      languages: prev.languages.filter(lang => lang.id !== id),
    }))
  }, [])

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
  }, [])

  const updateCertification = useCallback((id: string, field: keyof Certification, value: string) => {
    setData(prev => ({
      ...prev,
      certifications: prev.certifications.map(cert =>
        cert.id === id ? { ...cert, [field]: value } : cert
      ),
    }))
  }, [])

  const removeCertification = useCallback((id: string) => {
    setData(prev => ({
      ...prev,
      certifications: prev.certifications.filter(cert => cert.id !== id),
    }))
  }, [])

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
  }, [])

  const updateProject = useCallback((id: string, field: keyof Project, value: string | string[]) => {
    setData(prev => ({
      ...prev,
      projects: prev.projects.map(proj =>
        proj.id === id ? { ...proj, [field]: value } : proj
      ),
    }))
  }, [])

  const removeProject = useCallback((id: string) => {
    setData(prev => ({
      ...prev,
      projects: prev.projects.filter(proj => proj.id !== id),
    }))
  }, [])

  const duplicateProject = useCallback((id: string) => {
    setData(prev => {
      const i = prev.projects.findIndex(p => p.id === id)
      if (i === -1) return prev
      const projects = [...prev.projects]
      projects.splice(i + 1, 0, {
        ...projects[i],
        id: crypto.randomUUID(),
        technologies: [...projects[i].technologies],
      })
      return { ...prev, projects }
    })
  }, [])

  // Custom section handlers
  const addCustomSection = useCallback(() => {
    setData(prev => ({
      ...prev,
      customSections: [
        ...prev.customSections,
        { id: crypto.randomUUID(), title: '', items: [] },
      ],
    }))
  }, [])

  const updateCustomSectionTitle = useCallback((id: string, title: string) => {
    setData(prev => ({
      ...prev,
      customSections: prev.customSections.map(s => (s.id === id ? { ...s, title } : s)),
    }))
  }, [])

  const removeCustomSection = useCallback((id: string) => {
    setData(prev => ({
      ...prev,
      customSections: prev.customSections.filter(s => s.id !== id),
    }))
  }, [])

  const moveCustomSection = useCallback((id: string, dir: -1 | 1) => {
    setData(prev => {
      const i = prev.customSections.findIndex(s => s.id === id)
      if (i === -1) return prev
      const next = [...prev.customSections]
      const j = i + dir
      if (j < 0 || j >= next.length) return prev
      ;[next[i], next[j]] = [next[j], next[i]]
      return { ...prev, customSections: next }
    })
  }, [])

  const addCustomItem = useCallback((sectionId: string) => {
    setData(prev => ({
      ...prev,
      customSections: prev.customSections.map(s =>
        s.id === sectionId
          ? { ...s, items: [...s.items, { id: crypto.randomUUID(), title: '', subtitle: '', date: '', description: '' }] }
          : s
      ),
    }))
  }, [])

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
    [],
  )

  const removeCustomItem = useCallback((sectionId: string, itemId: string) => {
    setData(prev => ({
      ...prev,
      customSections: prev.customSections.map(s =>
        s.id === sectionId ? { ...s, items: s.items.filter(it => it.id !== itemId) } : s
      ),
    }))
  }, [])

  // Section order handlers
  const reorderSections = useCallback((sectionOrder: SectionType[]) => {
    setData(prev => ({ ...prev, sectionOrder }))
  }, [])

  // Settings handlers
  const updateSettings = useCallback((newSettings: Partial<ResumeSettings>) => {
    setSettings(prev => ({
      ...prev,
      ...newSettings,
    }))
  }, [])

  const loadSample = useCallback(() => {
    setData(generateSampleResume())
  }, [])

  // Document handlers (multiple saved CVs)
  const switchDocument = useCallback((id: string) => {
    if (id === activeId) return
    flushActiveDocument()
    const doc = documents.find((d) => d.id === id)
    if (!doc) return
    setActiveId(id)
    localStorage.setItem(ACTIVE_ID_KEY, id)
    setData(doc.data)
    setSettings(doc.settings)
  }, [activeId, documents, flushActiveDocument])

  const createDocument = useCallback(() => {
    flushActiveDocument()
    const newDoc = createBlankDocument(`CV ${documents.length + 1}`)
    setDocuments((prev) => {
      const next = [...prev, newDoc]
      persistDocuments(next)
      return next
    })
    setActiveId(newDoc.id)
    localStorage.setItem(ACTIVE_ID_KEY, newDoc.id)
    setData(newDoc.data)
    setSettings(newDoc.settings)
  }, [documents.length, flushActiveDocument])

  // Adds an imported CV as a new document and switches to it
  const importDocument = useCallback((payload: { name: string; data: any; settings: any }) => {
    flushActiveDocument()
    const newDoc: ResumeDocument = {
      id: crypto.randomUUID(),
      name: payload.name,
      data: normalizeData(payload.data),
      settings: normalizeSettings(payload.settings),
      updatedAt: Date.now(),
    }
    setDocuments((prev) => {
      const next = [...prev, newDoc]
      persistDocuments(next)
      return next
    })
    setActiveId(newDoc.id)
    localStorage.setItem(ACTIVE_ID_KEY, newDoc.id)
    setData(newDoc.data)
    setSettings(newDoc.settings)
  }, [flushActiveDocument])

  const duplicateDocument = useCallback((id: string) => {
    flushActiveDocument()
    const source = documents.find((d) => d.id === id)
    if (!source) return
    const copy: ResumeDocument = {
      ...source,
      id: crypto.randomUUID(),
      name: `${source.name} (copia)`,
      updatedAt: Date.now(),
    }
    setDocuments((prev) => {
      const next = [...prev, copy]
      persistDocuments(next)
      return next
    })
    setActiveId(copy.id)
    localStorage.setItem(ACTIVE_ID_KEY, copy.id)
    setData(copy.data)
    setSettings(copy.settings)
  }, [documents, flushActiveDocument])

  const renameDocument = useCallback((id: string, name: string) => {
    setDocuments((prev) => {
      const next = prev.map((doc) => (doc.id === id ? { ...doc, name } : doc))
      persistDocuments(next)
      return next
    })
  }, [])

  const deleteDocument = useCallback((id: string) => {
    setDocuments((prev) => {
      const remaining = prev.filter((doc) => doc.id !== id)
      const next = remaining.length > 0 ? remaining : [createBlankDocument('Mi CV')]
      persistDocuments(next)
      if (id === activeId) {
        const nextActive = next[0]
        setActiveId(nextActive.id)
        localStorage.setItem(ACTIVE_ID_KEY, nextActive.id)
        setData(nextActive.data)
        setSettings(nextActive.settings)
      }
      return next
    })
  }, [activeId])

  return {
    data,
    settings,
    isLoaded,
    documents,
    activeId,
    switchDocument,
    createDocument,
    importDocument,
    duplicateDocument,
    renameDocument,
    deleteDocument,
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
    addCertification,
    updateCertification,
    removeCertification,
    addProject,
    updateProject,
    removeProject,
    duplicateProject,
    reorderSections,
    addCustomSection,
    updateCustomSectionTitle,
    removeCustomSection,
    moveCustomSection,
    addCustomItem,
    updateCustomItem,
    removeCustomItem,
    updateSettings,
  }
}
