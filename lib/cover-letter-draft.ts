import type { ResumeData, ContentLanguage } from '@/types/resume'

const DEFAULTS: Record<ContentLanguage, { greeting: string; closing: string }> = {
  es: { greeting: 'Estimado equipo de selección,', closing: 'Atentamente,' },
  en: { greeting: 'Dear Hiring Team,', closing: 'Sincerely,' },
}

/**
 * A starting draft for the letter body, built from a resume's summary and
 * current role — not a finished letter, just enough of a head start that
 * "generate from my CV" isn't a blank page. The caller only applies fields
 * that are still empty, so this never overwrites what the user already wrote.
 */
export function draftBodyFromResume(resume: ResumeData, contentLanguage: ContentLanguage): string {
  const paragraphs: string[] = []
  if (resume.summary.trim()) paragraphs.push(resume.summary.trim())

  // "Current role" heuristic: an entry with no end date (still ongoing) if
  // one exists, otherwise whichever experience is listed first — there's no
  // guaranteed chronological order to sectionOrder/experiences, so this is a
  // best-effort pick, not a claim of true recency.
  const current = resume.experiences.find((e) => !e.endDate.trim()) ?? resume.experiences[0]
  if (current && (current.position.trim() || current.company.trim())) {
    const role = current.position.trim()
    const company = current.company.trim()
    paragraphs.push(
      contentLanguage === 'es'
        ? `Actualmente me desempeño como ${role || 'profesional'}${company ? ` en ${company}` : ''}, donde he desarrollado experiencia relevante para este puesto.`
        : `I currently work as ${role || 'a professional'}${company ? ` at ${company}` : ''}, where I've built experience relevant to this role.`,
    )
  }

  return paragraphs.join('\n\n')
}

export function draftGreeting(contentLanguage: ContentLanguage): string {
  return DEFAULTS[contentLanguage].greeting
}

export function draftClosing(contentLanguage: ContentLanguage): string {
  return DEFAULTS[contentLanguage].closing
}
