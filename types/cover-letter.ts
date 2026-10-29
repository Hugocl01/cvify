import type { PersonalInfo, ResumeSettings } from './resume'

export interface CoverLetterRecipient {
  companyName: string
  hiringManagerName: string
  /** Position being applied for — distinct from personalInfo.jobTitle */
  role: string
  address: string
}

export interface CoverLetterParagraph {
  id: string
  text: string
}

export interface CoverLetterData {
  personalInfo: PersonalInfo
  recipient: CoverLetterRecipient
  /** Shown top-right in most letter templates */
  date: string
  /** Optional "Re: Application for X" line */
  subject: string
  greeting: string
  /** Ordered, drag-reorderable via the existing SortableList — each needs a stable id, unlike a plain string, for drag identity to track correctly across reorders */
  bodyParagraphs: CoverLetterParagraph[]
  closing: string
  /** Defaults to personalInfo.fullName, independently editable */
  signatureName: string
  /** Id of the resume last used for "pull contact info" — a UI hint only, not a live sync */
  linkedResumeId?: string
}

// Same shape as ResumeSettings (template/color/font/contentLanguage) — the 24
// template ids apply to both document kinds, so there's no separate union.
export type CoverLetterSettings = ResumeSettings
