'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import type { 
  ResumeData, 
  ResumeSettings, 
  Experience, 
  Education, 
  Language, 
  Certification, 
  Project,
  SectionType
} from '@/types/resume'
import { generateSampleResume } from '@/lib/sample-resume'

const STORAGE_KEY = 'resume-builder-data'
const SETTINGS_KEY = 'resume-builder-settings'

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
  experiences: [],
  education: [],
  skills: [],
  languages: [],
  certifications: [],
  projects: [],
  sectionOrder: ['experience', 'education', 'skills', 'languages', 'certifications', 'projects'],
}

const defaultSettings: ResumeSettings = {
  template: 'linkedin',
  primaryColor: '#0A66C2',
  fontFamily: 'sans',
  fontSize: 'medium',
  lineSpacing: 'normal',
}

export function useResumeStore() {
  const [data, setData] = useState<ResumeData>(defaultResumeData)
  const [settings, setSettings] = useState<ResumeSettings>(defaultSettings)
  const [isLoaded, setIsLoaded] = useState(false)

  // Load data from localStorage on mount
  useEffect(() => {
    const savedData = localStorage.getItem(STORAGE_KEY)
    const savedSettings = localStorage.getItem(SETTINGS_KEY)
    
    if (savedData) {
      try {
        const parsed = JSON.parse(savedData)
        // Merge with defaults to handle new fields
        setData({
          ...defaultResumeData,
          ...parsed,
          personalInfo: { ...defaultResumeData.personalInfo, ...parsed.personalInfo },
          sectionOrder: parsed.sectionOrder || defaultResumeData.sectionOrder,
        })
      } catch (e) {
        console.error('Failed to parse saved resume data:', e)
      }
    }
    
    if (savedSettings) {
      try {
        const parsed = JSON.parse(savedSettings)
        setSettings({ ...defaultSettings, ...parsed })
      } catch (e) {
        console.error('Failed to parse saved settings:', e)
      }
    }
    
    setIsLoaded(true)
  }, [])

  // Save data to localStorage, debounced so fast typing doesn't write on every keystroke
  const dataSaveTimeout = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(() => {
    if (!isLoaded) return
    if (dataSaveTimeout.current) clearTimeout(dataSaveTimeout.current)
    dataSaveTimeout.current = setTimeout(() => {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
    }, 400)
    return () => {
      if (dataSaveTimeout.current) clearTimeout(dataSaveTimeout.current)
    }
  }, [data, isLoaded])

  // Save settings to localStorage, debounced the same way
  const settingsSaveTimeout = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(() => {
    if (!isLoaded) return
    if (settingsSaveTimeout.current) clearTimeout(settingsSaveTimeout.current)
    settingsSaveTimeout.current = setTimeout(() => {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings))
    }, 400)
    return () => {
      if (settingsSaveTimeout.current) clearTimeout(settingsSaveTimeout.current)
    }
  }, [settings, isLoaded])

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

  // Skills handlers
  const addSkill = useCallback((skill: string) => {
    if (skill.trim() && !data.skills.includes(skill.trim())) {
      setData(prev => ({
        ...prev,
        skills: [...prev.skills, skill.trim()],
      }))
    }
  }, [data.skills])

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

  return {
    data,
    settings,
    isLoaded,
    loadSample,
    updatePersonalInfo,
    addExperience,
    updateExperience,
    removeExperience,
    reorderExperiences,
    addEducation,
    updateEducation,
    removeEducation,
    reorderEducation,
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
    reorderSections,
    updateSettings,
  }
}
