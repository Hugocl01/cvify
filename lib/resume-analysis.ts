import type { ResumeData, ResumeSettings } from '@/types/resume'
import { emailError, dateRangeError, SUMMARY_RECOMMENDED_MAX } from '@/lib/validation'
import { ATS_RISK_TEMPLATES } from '@/lib/template-registry'
import type messages from '@/messages/es.json'

export type CheckStatus = 'ok' | 'warn' | 'fail'

export interface AnalysisCheck {
  id: string
  label: string
  status: CheckStatus
  detail: string
}

export interface ResumeAnalysis {
  score: number
  checks: AnalysisCheck[]
}

/** Translator scoped to the `analysis` message namespace (see messages/{es,en}.json). */
type AnalysisMessages = (typeof messages)['analysis']
type LabelKey = keyof AnalysisMessages['labels'] & string
type DetailKey = keyof AnalysisMessages['details'] & string
/** Checked against messages/es.json: a check can't point at copy that doesn't exist. */
export type AnalysisTranslator = (key: `labels.${LabelKey}` | `details.${DetailKey}`, values?: Record<string, string | number>) => string

/**
 * Lightweight, offline heuristic review of a CV. Not a real ATS, but it catches
 * the mistakes that most often sink one: missing contact data, no summary,
 * undated or impossibly-dated jobs, thin descriptions, no quantified results.
 */
export function analyzeResume(data: ResumeData, settings: ResumeSettings, t: AnalysisTranslator): ResumeAnalysis {
  const { personalInfo: p, summary, experiences, education, skills } = data
  const checks: AnalysisCheck[] = []
  const add = (id: string, labelKey: LabelKey, status: CheckStatus, detailKey: DetailKey, values?: Record<string, string | number>) =>
    checks.push({ id, label: t(`labels.${labelKey}`), status, detail: t(`details.${detailKey}`, values) })

  // Contact
  if (!p.email.trim()) add('email', 'email', 'fail', 'emailMissing')
  else if (emailError(p.email)) add('email', 'email', 'warn', 'emailInvalid')
  else if (/ejemplo\.com$|example\.com$/i.test(p.email.trim())) add('email', 'email', 'warn', 'emailExample')
  else add('email', 'email', 'ok', 'emailOk')

  add('phone', 'phone', p.phone.trim() ? 'ok' : 'warn', p.phone.trim() ? 'phoneOk' : 'phoneMissing')
  add('location', 'location', p.location.trim() ? 'ok' : 'warn', p.location.trim() ? 'locationOk' : 'locationMissing')
  add('title', 'title', p.jobTitle.trim() ? 'ok' : 'warn', p.jobTitle.trim() ? 'titleOk' : 'titleMissing')

  // Summary
  const sl = summary.trim().length
  if (sl === 0) add('summary', 'summary', 'warn', 'summaryMissing')
  else if (sl < 40) add('summary', 'summary', 'warn', 'summaryTooShort')
  else if (sl > SUMMARY_RECOMMENDED_MAX) add('summary', 'summary', 'warn', 'summaryTooLong')
  else add('summary', 'summary', 'ok', 'summaryOk')

  // Experience
  if (experiences.length === 0) {
    add('exp', 'experience', 'fail', 'expMissing')
  } else {
    const undated = experiences.filter((e) => !e.startDate).length
    const badRange = experiences.filter((e) => dateRangeError(e.startDate, e.endDate) !== null).length
    const thin = experiences.filter((e) => e.description.trim().length < 40).length
    const quantified = experiences.some((e) => /\d/.test(e.description))
    const missingRole = experiences.filter((e) => !e.position.trim() || !e.company.trim()).length

    if (missingRole > 0) add('exp-role', 'expRole', 'fail', 'expRoleIssue', { count: missingRole })
    else add('exp-role', 'expRole', 'ok', 'expRoleOk')

    if (undated > 0) add('exp-dates', 'expDates', 'fail', 'expDatesUndated', { count: undated })
    else if (badRange > 0) add('exp-dates', 'expDates', 'fail', 'expDatesBadRange', { count: badRange })
    else add('exp-dates', 'expDates', 'ok', 'expDatesOk')

    if (thin > 0) add('exp-desc', 'expDesc', 'warn', 'expDescThin', { count: thin })
    else add('exp-desc', 'expDesc', 'ok', 'expDescOk')

    add('exp-metrics', 'expMetrics', quantified ? 'ok' : 'warn', quantified ? 'expMetricsOk' : 'expMetricsMissing')
  }

  // Education & skills
  add('edu', 'education', education.length > 0 ? 'ok' : 'warn', education.length > 0 ? 'educationOk' : 'educationMissing')

  if (skills.length === 0) add('skills', 'skills', 'fail', 'skillsMissing')
  else if (skills.length < 5) add('skills', 'skills', 'warn', 'skillsFew')
  else if (skills.length > 25) add('skills', 'skills', 'warn', 'skillsMany')
  else add('skills', 'skills', 'ok', 'skillsOk', { count: skills.length })

  // Template / photo interaction
  const isAtsTemplate = settings.template.startsWith('ats-') || settings.template === 'monochrome'
  if (isAtsTemplate && p.photo) {
    add('photo', 'photoAtsTemplate', 'warn', 'photoAtsWarning')
  }

  // Multi-column layouts read out of order to a real ATS parser (see the ATS
  // tips below the checklist) — flag it so the choice is informed, not a
  // silent trap for someone applying through a strict tracking system.
  if (ATS_RISK_TEMPLATES.has(settings.template)) {
    add('template-ats', 'templateAts', 'warn', 'templateAtsRisk')
  }

  // Score: fail = 0, warn = 0.5, ok = 1, averaged
  const weight = (s: CheckStatus) => (s === 'ok' ? 1 : s === 'warn' ? 0.5 : 0)
  const score = checks.length
    ? Math.round((checks.reduce((sum, c) => sum + weight(c.status), 0) / checks.length) * 100)
    : 0

  // Sort worst-first for display
  const order: Record<CheckStatus, number> = { fail: 0, warn: 1, ok: 2 }
  checks.sort((a, b) => order[a.status] - order[b.status])

  return { score, checks }
}
