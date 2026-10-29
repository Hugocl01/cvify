export interface PersonalInfo {
  fullName: string
  jobTitle: string
  email: string
  phone: string
  location: string
  website: string
  linkedin: string
  photo: string | null
}

export interface Experience {
  id: string
  company: string
  position: string
  startDate: string
  endDate: string
  description: string
}

export interface Education {
  id: string
  institution: string
  degree: string
  startDate: string
  endDate: string
  description: string
}

export interface Language {
  id: string
  name: string
  level: 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2' | 'Nativo'
}

export interface Certification {
  id: string
  name: string
  issuer: string
  date: string
  url: string
}

export interface Project {
  id: string
  name: string
  description: string
  url: string
  technologies: string[]
}

export type SectionType = 'experience' | 'education' | 'skills' | 'languages' | 'certifications' | 'projects'

/** One entry in the section order: a built-in section, or `custom` — where the user's own sections (volunteering, awards…) go. */
export type SectionOrderItem = SectionType | 'custom'

export const BUILTIN_SECTIONS: readonly SectionType[] = ['experience', 'education', 'skills', 'languages', 'certifications', 'projects']
export const isBuiltinSection = (item: SectionOrderItem): item is SectionType => item !== 'custom'

export interface CustomSectionItem {
  id: string
  title: string
  subtitle: string
  date: string
  description: string
}

/** User-defined section (volunteering, awards, publications, references, …) rendered after the built-in ones */
export interface CustomSection {
  id: string
  title: string
  items: CustomSectionItem[]
}

export interface ResumeData {
  personalInfo: PersonalInfo
  /** Short professional summary / profile shown near the top of every template */
  summary: string
  experiences: Experience[]
  education: Education[]
  skills: string[]
  languages: Language[]
  certifications: Certification[]
  projects: Project[]
  customSections: CustomSection[]
  /** Order of the sections below the header. Includes `custom` once: where the user's own sections render. */
  sectionOrder: SectionOrderItem[]
}

export type TemplateType =
  | 'modern' | 'classic' | 'linkedin' | 'minimal' | 'executive' | 'compact' | 'creative' | 'timeline' | 'professional' | 'elegant'
  | 'editorial' | 'developer' | 'infographic' | 'duotone'
  | 'nordic' | 'impact' | 'soft-sidebar' | 'cards'
  | 'ats-basic' | 'ats-plus' | 'monochrome' | 'ats-compact' | 'swiss' | 'dark-sidebar' | 'photo-banner' | 'editorial-columns' | 'dark-timeline' | 'portfolio'

export type FontFamily = 'sans' | 'serif' | 'mono' | 'editorial' | 'rounded' | 'display'

export type ContentLanguage = 'es' | 'en'

export interface ResumeSettings {
  template: TemplateType
  primaryColor: string
  fontFamily: FontFamily
  /** Percentage scale applied to the base font sizes, e.g. 100 = default */
  fontScale: number
  /** CSS line-height multiplier */
  lineHeight: number
  /**
   * Language of the CV's own content (section headings, date formatting) —
   * independent of the site's UI language. Defaults to the UI locale active
   * when the document was created, but a Spanish speaker using the English
   * interface may still want their CV in Spanish, so it's user-editable.
   */
  contentLanguage: ContentLanguage
  /**
   * Percentage scale applied to every spacing utility inside the document (padding, margins,
   * gaps) via Tailwind's `--spacing` variable: 100 = as designed, lower = denser.
   */
  spacing: number
  /** Sections that must start on a new page. */
  pageBreaks: SectionType[]
}

// The document-level wrapper (id/name/data/settings/updatedAt + a `kind`
// discriminant) lives in types/document.ts, alongside its cover-letter sibling.
