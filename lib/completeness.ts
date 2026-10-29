import type { ResumeData, SectionType } from '@/types/resume'

export type CompletenessId = 'name' | 'title' | 'email' | 'phone' | 'location' | 'summary' | 'experience' | 'education' | 'skills' | 'languages'

/** Where in the editor the user fixes this: a top card, or one of the sortable sections. */
export type CompletenessTarget = 'personal' | 'summary' | SectionType

export interface CompletenessItem {
  id: CompletenessId
  done: boolean
  weight: number
  target: CompletenessTarget
}

export interface Completeness {
  /** 0–100. */
  percent: number
  items: CompletenessItem[]
}

/**
 * How filled-in a CV is, as a plain weighted checklist (weights add up to 100). Deliberately about
 * *presence*, not quality: the review dialog judges quality. This is the quick "what's still empty".
 */
export function resumeCompleteness(data: ResumeData): Completeness {
  const { personalInfo: p } = data
  const filled = (v: string) => v.trim() !== ''
  const items: CompletenessItem[] = [
    { id: 'name', done: filled(p.fullName), weight: 10, target: 'personal' },
    { id: 'title', done: filled(p.jobTitle), weight: 8, target: 'personal' },
    { id: 'email', done: filled(p.email), weight: 10, target: 'personal' },
    { id: 'phone', done: filled(p.phone), weight: 6, target: 'personal' },
    { id: 'location', done: filled(p.location), weight: 6, target: 'personal' },
    { id: 'summary', done: data.summary.trim().length >= 40, weight: 10, target: 'summary' },
    {
      id: 'experience',
      done: data.experiences.some((e) => filled(e.position) && filled(e.company) && filled(e.startDate)),
      weight: 22,
      target: 'experience',
    },
    { id: 'education', done: data.education.some((e) => filled(e.degree) || filled(e.institution)), weight: 10, target: 'education' },
    { id: 'skills', done: data.skills.length >= 5, weight: 12, target: 'skills' },
    { id: 'languages', done: data.languages.length > 0, weight: 6, target: 'languages' },
  ]
  const percent = items.reduce((sum, item) => sum + (item.done ? item.weight : 0), 0)
  return { percent, items }
}
