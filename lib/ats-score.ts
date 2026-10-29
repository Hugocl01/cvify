import type { ResumeData, ResumeSettings } from '@/types/resume'
import { ATS_RISK_TEMPLATES } from '@/lib/template-registry'
import { dateRangeError } from '@/lib/validation'

export type AtsFactorStatus = 'ok' | 'warn' | 'fail'

export interface AtsFactor {
  id: AtsFactorId
  status: AtsFactorStatus
  /** Points earned out of `max`. */
  points: number
  max: number
  /** Optional value for the message template (e.g. a count). */
  count?: number
}

export type AtsFactorId =
  | 'layout'
  | 'photo'
  | 'contact'
  | 'sections'
  | 'dates'
  | 'headings'
  | 'font'
  | 'length'

export interface AtsReport {
  /** 0–100. */
  score: number
  factors: AtsFactor[]
}

/** Templates built for ATS: single column, plain text, standard headings. */
const ATS_FRIENDLY = (t: ResumeSettings['template']) => t.startsWith('ats-') || t === 'monochrome'

const DECORATIVE_FONTS: ReadonlySet<ResumeSettings['fontFamily']> = new Set(['rounded', 'display'])

/**
 * How well a *real* applicant-tracking parser is likely to read this CV, as a transparent
 * rule-based score. Complements `analyzeResume` (which judges content quality): this one is
 * about structure and layout — the things that make a parser drop or scramble text.
 * Weights add up to 100.
 */
export function analyzeAts(data: ResumeData, settings: ResumeSettings): AtsReport {
  const factors: AtsFactor[] = []
  const add = (id: AtsFactorId, max: number, status: AtsFactorStatus, count?: number) => {
    const points = status === 'ok' ? max : status === 'warn' ? Math.round(max / 2) : 0
    factors.push({ id, status, points, max, count })
  }

  // 1. Reading order: multi-column layouts get interleaved by linear text extraction.
  if (ATS_FRIENDLY(settings.template)) add('layout', 30, 'ok')
  else if (ATS_RISK_TEMPLATES.has(settings.template)) add('layout', 30, 'fail')
  else add('layout', 30, 'warn')

  // 2. Photos are ignored at best, and can break parsing at worst.
  add('photo', 10, data.personalInfo.photo ? 'warn' : 'ok')

  // 3. Contact data must be real text the parser can find.
  const contactMissing = [data.personalInfo.email, data.personalInfo.phone, data.personalInfo.fullName].filter((v) => !v.trim()).length
  add('contact', 15, contactMissing === 0 ? 'ok' : contactMissing === 1 ? 'warn' : 'fail', contactMissing)

  // 4. Core sections present: parsers map content by section.
  const missingSections = [data.experiences.length > 0, data.education.length > 0, data.skills.length > 0].filter((ok) => !ok).length
  add('sections', 15, missingSections === 0 ? 'ok' : missingSections === 1 ? 'warn' : 'fail', missingSections)

  // 5. Dates: parsers compute tenure from them.
  if (data.experiences.length === 0) add('dates', 15, 'warn')
  else {
    const bad = data.experiences.filter((e) => !e.startDate || dateRangeError(e.startDate, e.endDate) !== null).length
    add('dates', 15, bad === 0 ? 'ok' : bad === data.experiences.length ? 'fail' : 'warn', bad)
  }

  // 6. Custom sections have non-standard headings a parser may not recognise.
  const custom = data.customSections.filter((s) => s.items.length > 0).length
  add('headings', 5, custom === 0 ? 'ok' : 'warn', custom)

  // 7. Decorative typefaces can be mis-OCR'd or substituted.
  add('font', 5, DECORATIVE_FONTS.has(settings.fontFamily) ? 'warn' : 'ok')

  // 8. Content length: very long documents are truncated by some systems.
  const words = [
    data.summary,
    ...data.experiences.map((e) => e.description),
    ...data.education.map((e) => e.description),
    ...data.projects.map((p) => p.description),
  ]
    .join(' ')
    .split(/\s+/)
    .filter(Boolean).length
  add('length', 5, words > 900 ? 'warn' : 'ok')

  const score = Math.round(factors.reduce((sum, f) => sum + f.points, 0))
  return { score, factors }
}
