'use client'

import { useCallback } from 'react'
import type { useDocumentStore } from './use-document-store'
import { generateSampleCoverLetter } from '@/lib/sample-cover-letter'
import { draftBodyFromResume, draftGreeting, draftClosing } from '@/lib/cover-letter-draft'
import type { CoverLetterData, CoverLetterRecipient, CoverLetterSettings } from '@/types/cover-letter'
import type { ResumeDocument } from '@/types/document'

/**
 * Cover-letter-specific field mutators, layered on top of the generic
 * `useDocumentStore` — same relationship as `useResumeEditor` has to it (see
 * that file for why the store is passed in rather than created here).
 */
export function useCoverLetterEditor(store: ReturnType<typeof useDocumentStore>) {
  const data = store.activeData as CoverLetterData
  const settings = store.activeSettings as CoverLetterSettings
  const setData = store.setActiveData as (updater: (prev: CoverLetterData) => CoverLetterData) => void
  const setSettings = store.setActiveSettings as (updater: (prev: CoverLetterSettings) => CoverLetterSettings) => void

  const updatePersonalInfo = useCallback((field: keyof CoverLetterData['personalInfo'], value: string | null) => {
    setData(prev => ({ ...prev, personalInfo: { ...prev.personalInfo, [field]: value } }))
  }, [setData])

  const updateRecipient = useCallback((field: keyof CoverLetterRecipient, value: string) => {
    setData(prev => ({ ...prev, recipient: { ...prev.recipient, [field]: value } }))
  }, [setData])

  const updateDate = useCallback((value: string) => {
    setData(prev => ({ ...prev, date: value }))
  }, [setData])

  const updateSubject = useCallback((value: string) => {
    setData(prev => ({ ...prev, subject: value }))
  }, [setData])

  const updateGreeting = useCallback((value: string) => {
    setData(prev => ({ ...prev, greeting: value }))
  }, [setData])

  const addBodyParagraph = useCallback(() => {
    setData(prev => ({ ...prev, bodyParagraphs: [...prev.bodyParagraphs, { id: crypto.randomUUID(), text: '' }] }))
  }, [setData])

  const updateBodyParagraph = useCallback((id: string, text: string) => {
    setData(prev => ({
      ...prev,
      bodyParagraphs: prev.bodyParagraphs.map((p) => (p.id === id ? { ...p, text } : p)),
    }))
  }, [setData])

  const removeBodyParagraph = useCallback((id: string) => {
    setData(prev => ({
      ...prev,
      bodyParagraphs: prev.bodyParagraphs.length > 1 ? prev.bodyParagraphs.filter((p) => p.id !== id) : prev.bodyParagraphs,
    }))
  }, [setData])

  const reorderBodyParagraphs = useCallback((bodyParagraphs: CoverLetterData['bodyParagraphs']) => {
    setData(prev => ({ ...prev, bodyParagraphs }))
  }, [setData])

  const updateClosing = useCallback((value: string) => {
    setData(prev => ({ ...prev, closing: value }))
  }, [setData])

  const updateSignatureName = useCallback((value: string) => {
    setData(prev => ({ ...prev, signatureName: value }))
  }, [setData])

  // One-time copy, not a live link: keeps two independently-saved documents
  // from having to stay reactively in sync, which would be fragile. The
  // resume's name is kept only as a UI hint on where the contact info came from.
  //
  // Beyond contact info (always copied), this also seeds a starting draft —
  // greeting, an opening body paragraph from the resume's summary/current
  // role, closing, and signature — but only into fields that are still
  // empty, so it never overwrites text the user already wrote.
  const pullContactFromResume = useCallback((resume: ResumeDocument) => {
    setData(prev => {
      const next: CoverLetterData = {
        ...prev,
        personalInfo: { ...resume.data.personalInfo },
        linkedResumeId: resume.id,
      }
      const isBodyBlank = prev.bodyParagraphs.every((p) => !p.text.trim())
      if (isBodyBlank) {
        const draft = draftBodyFromResume(resume.data, settings.contentLanguage)
        if (draft) next.bodyParagraphs = [{ id: crypto.randomUUID(), text: draft }]
      }
      if (!prev.greeting.trim()) next.greeting = draftGreeting(settings.contentLanguage)
      if (!prev.closing.trim()) next.closing = draftClosing(settings.contentLanguage)
      if (!prev.signatureName.trim() && resume.data.personalInfo.fullName.trim()) {
        next.signatureName = resume.data.personalInfo.fullName
      }
      return next
    })
  }, [setData, settings.contentLanguage])

  const updateSettings = useCallback((newSettings: Partial<CoverLetterSettings>) => {
    setSettings(prev => ({ ...prev, ...newSettings }))
  }, [setSettings])

  const loadSample = useCallback((locale: 'es' | 'en' = 'es') => {
    const sample = generateSampleCoverLetter(locale)
    setData(prev => ({ ...prev, ...sample }))
    setSettings(prev => ({ ...prev, contentLanguage: locale }))
  }, [setData, setSettings])

  return {
    data,
    settings,
    isLoaded: store.isLoaded,
    documents: store.documents.filter((doc) => doc.kind === 'cover-letter'),
    activeId: store.activeId,
    switchDocument: store.switchDocument,
    createDocument: store.createCoverLetterDocument,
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
    updateRecipient,
    updateDate,
    updateSubject,
    updateGreeting,
    addBodyParagraph,
    updateBodyParagraph,
    removeBodyParagraph,
    reorderBodyParagraphs,
    updateClosing,
    updateSignatureName,
    pullContactFromResume,
    updateSettings,
  }
}
