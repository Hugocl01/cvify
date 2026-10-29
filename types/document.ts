import type { ResumeData, ResumeSettings } from './resume'
import type { CoverLetterData, CoverLetterSettings } from './cover-letter'

export type DocumentKind = 'resume' | 'cover-letter'

export interface ResumeDocument {
  kind: 'resume'
  id: string
  name: string
  data: ResumeData
  settings: ResumeSettings
  updatedAt: number
}

export interface CoverLetterDocument {
  kind: 'cover-letter'
  id: string
  name: string
  data: CoverLetterData
  settings: CoverLetterSettings
  updatedAt: number
}

export type CvifyDocument = ResumeDocument | CoverLetterDocument

export function isResumeDocument(doc: CvifyDocument): doc is ResumeDocument {
  return doc.kind === 'resume'
}

export function isCoverLetterDocument(doc: CvifyDocument): doc is CoverLetterDocument {
  return doc.kind === 'cover-letter'
}
