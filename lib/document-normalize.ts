import { clampNumber, sanitizeColor, sanitizePhoto } from '@/lib/sanitize'
import { TEMPLATE_IDS } from '@/lib/template-registry'
import { BUILTIN_SECTIONS, type ResumeData, type ResumeSettings, type SectionOrderItem } from '@/types/resume'
import type { CoverLetterData, CoverLetterSettings } from '@/types/cover-letter'
import type { CvifyDocument, DocumentKind } from '@/types/document'

export const defaultResumeData: ResumeData = {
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
  sectionOrder: ['experience', 'education', 'skills', 'languages', 'certifications', 'projects', 'custom'],
}

export const defaultResumeSettings: ResumeSettings = {
  template: 'linkedin',
  primaryColor: '#0A66C2',
  fontFamily: 'sans',
  fontScale: 100,
  lineHeight: 1.5,
  contentLanguage: 'es',
  spacing: 100,
  pageBreaks: [],
}

export const defaultCoverLetterData: CoverLetterData = {
  personalInfo: { ...defaultResumeData.personalInfo },
  recipient: { companyName: '', hiringManagerName: '', role: '', address: '' },
  date: '',
  subject: '',
  greeting: '',
  bodyParagraphs: [{ id: crypto.randomUUID(), text: '' }],
  closing: '',
  signatureName: '',
}

// Same shape/defaults as a resume's — see types/cover-letter.ts.
export const defaultCoverLetterSettings: CoverLetterSettings = defaultResumeSettings

const ORDER_ITEMS: readonly string[] = [...BUILTIN_SECTIONS, 'custom']

/**
 * Keeps only known entries, drops repeats, and makes sure `custom` is present. Documents saved before
 * custom sections could be placed have no `custom` entry; appending it reproduces their old layout
 * (user sections last), so nothing moves for existing users.
 */
export function normalizeSectionOrder(raw: unknown): SectionOrderItem[] {
  const order: SectionOrderItem[] = []
  if (Array.isArray(raw)) {
    for (const item of raw) if (ORDER_ITEMS.includes(item) && !order.includes(item)) order.push(item)
  }
  if (order.length === 0) return [...defaultResumeData.sectionOrder]
  if (!order.includes('custom')) order.push('custom')
  return order
}

/** Merges onto the defaults and makes the photo safe: only an inline image survives (see lib/sanitize.ts). */
function normalizePersonalInfo(raw: any): ResumeData['personalInfo'] {
  const merged = { ...defaultResumeData.personalInfo, ...raw }
  return { ...merged, photo: sanitizePhoto(merged.photo) }
}

/** The entries of a list section, keeping only real objects: a template reads fields off every one of them. */
function entries<T>(raw: unknown): T[] {
  return (Array.isArray(raw) ? raw.filter((item) => item !== null && typeof item === 'object' && !Array.isArray(item)) : []) as T[]
}

export function normalizeResumeData(parsed: any): ResumeData {
  // Hand-edited files and links from strangers can put anything under these keys, and the templates call
  // `.map` / `.length` on them: keep only the shapes the app itself writes.
  return {
    ...defaultResumeData,
    ...parsed,
    personalInfo: normalizePersonalInfo(parsed?.personalInfo),
    summary: typeof parsed?.summary === 'string' ? parsed.summary : defaultResumeData.summary,
    experiences: entries(parsed?.experiences),
    education: entries(parsed?.education),
    skills: Array.isArray(parsed?.skills) ? parsed.skills.filter((skill: unknown): skill is string => typeof skill === 'string') : [],
    languages: entries(parsed?.languages),
    certifications: entries(parsed?.certifications),
    projects: entries(parsed?.projects),
    customSections: entries(parsed?.customSections),
    sectionOrder: normalizeSectionOrder(parsed?.sectionOrder),
  }
}

export function normalizeResumeSettings(parsed: any): ResumeSettings {
  const merged = { ...defaultResumeSettings, ...parsed }
  // Documents saved before these settings existed, hand-edited files and links from strangers may carry
  // bad values: keep only what the app itself could have produced.
  merged.spacing = clampNumber(merged.spacing, 60, 130, defaultResumeSettings.spacing)
  merged.fontScale = clampNumber(merged.fontScale, 50, 150, defaultResumeSettings.fontScale)
  merged.lineHeight = clampNumber(merged.lineHeight, 1, 2.5, defaultResumeSettings.lineHeight)
  merged.primaryColor = sanitizeColor(merged.primaryColor, defaultResumeSettings.primaryColor)
  if (!TEMPLATE_IDS.includes(merged.template)) merged.template = defaultResumeSettings.template
  if (!['es', 'en'].includes(merged.contentLanguage)) merged.contentLanguage = defaultResumeSettings.contentLanguage
  if (!['sans', 'serif', 'mono', 'editorial', 'rounded', 'display'].includes(merged.fontFamily)) merged.fontFamily = defaultResumeSettings.fontFamily
  merged.pageBreaks = Array.isArray(merged.pageBreaks) ? merged.pageBreaks.filter((s: unknown) => BUILTIN_SECTIONS.includes(s as never)) : []
  return merged
}

function normalizeParagraphs(raw: any): CoverLetterData['bodyParagraphs'] {
  if (!Array.isArray(raw) || raw.length === 0) return [{ id: crypto.randomUUID(), text: '' }]
  // Back-compat: an earlier in-development shape stored bodyParagraphs as string[].
  return raw.map((p: any) => (typeof p === 'string' ? { id: crypto.randomUUID(), text: p } : { id: p.id ?? crypto.randomUUID(), text: p.text ?? '' }))
}

export function normalizeCoverLetterData(parsed: any): CoverLetterData {
  return {
    ...defaultCoverLetterData,
    ...parsed,
    personalInfo: normalizePersonalInfo(parsed?.personalInfo),
    recipient: { ...defaultCoverLetterData.recipient, ...parsed?.recipient },
    bodyParagraphs: normalizeParagraphs(parsed?.bodyParagraphs),
  }
}

export function normalizeCoverLetterSettings(parsed: any): CoverLetterSettings {
  return normalizeResumeSettings({ ...defaultCoverLetterSettings, ...parsed })
}

/**
 * Normalizes one raw document loaded from localStorage into a well-shaped
 * `CvifyDocument`, dispatching on `kind`. Absence of `kind` unambiguously
 * means "resume" — every document saved before this field existed was one —
 * so defaulting to it is a fact, not a heuristic. Returns `null` for a
 * document whose shape is too broken to use so the caller can skip just that
 * one instead of losing every document to a single bad entry.
 */
export function normalizeDocument(raw: any): CvifyDocument | null {
  if (!raw || typeof raw !== 'object' || typeof raw.id !== 'string') return null
  const kind: DocumentKind = raw.kind === 'cover-letter' ? 'cover-letter' : 'resume'
  const base = { id: raw.id, name: typeof raw.name === 'string' ? raw.name : '', updatedAt: raw.updatedAt ?? Date.now() }

  if (kind === 'cover-letter') {
    return { ...base, kind, data: normalizeCoverLetterData(raw.data), settings: normalizeCoverLetterSettings(raw.settings) }
  }
  return { ...base, kind, data: normalizeResumeData(raw.data), settings: normalizeResumeSettings(raw.settings) }
}

export function createBlankDocument(kind: DocumentKind, name: string): CvifyDocument {
  const base = { id: crypto.randomUUID(), name, updatedAt: Date.now() }
  if (kind === 'cover-letter') {
    return { ...base, kind, data: defaultCoverLetterData, settings: defaultCoverLetterSettings }
  }
  return { ...base, kind, data: defaultResumeData, settings: defaultResumeSettings }
}

/** JSON with sorted keys, leaving out the fields that differ between two blank documents (ids, today's date). */
function canonical(value: unknown): string {
  return JSON.stringify(value, (key, item) => {
    if (key === 'id' || key === 'date') return undefined
    if (item && typeof item === 'object' && !Array.isArray(item)) return Object.fromEntries(Object.entries(item).sort(([a], [b]) => a.localeCompare(b)))
    return item
  })
}

/** A document nobody has typed anything into yet (what a brand-new browser starts with). */
export function isUntouchedDocument(doc: CvifyDocument): boolean {
  return canonical(doc.data) === canonical(createBlankDocument(doc.kind, '').data)
}
