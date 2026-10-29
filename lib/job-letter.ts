import { defaultCoverLetterData } from '@/lib/document-normalize'
import { matchJob } from '@/lib/job-match'
import { todayIso } from '@/lib/applications'
import type { CoverLetterData } from '@/types/cover-letter'
import type { ContentLanguage, Experience, ResumeData } from '@/types/resume'

/**
 * A first draft of a cover letter for one specific job posting, composed from the user's own CV
 * and from which of the posting's keywords the CV already covers. It is a template filled with
 * real facts — no generated claims — so it only ever says things the CV supports. It's a starting
 * point for the user to edit, not a finished letter.
 */

export interface JobLetterInput {
  data: ResumeData
  language: ContentLanguage
  posting: string
  company: string
  role: string
  now?: Date
}

/** Whole years between the earliest start date and now (or the latest end date), or 0. */
export function yearsOfExperience(experiences: Experience[], now = new Date()): number {
  const starts = experiences.map((e) => e.startDate).filter(Boolean).sort()
  if (starts.length === 0) return 0
  const [y, m] = starts[0].split('-').map(Number)
  if (!y) return 0
  const months = (now.getFullYear() - y) * 12 + (now.getMonth() + 1 - (m || 1))
  return Math.max(0, Math.floor(months / 12))
}

const joinList = (items: string[], language: ContentLanguage) => {
  if (items.length <= 1) return items.join('')
  const and = language === 'es' ? 'y' : 'and'
  return `${items.slice(0, -1).join(', ')} ${and} ${items[items.length - 1]}`
}

/** First sentence of a description, without bullets, capped so it reads as a highlight. */
function firstAchievement(description: string): string {
  const line = description
    .split('\n')
    .map((l) => l.replace(/^[\s•·▪■●◦‣⁃*-]+/, '').trim())
    .find(Boolean)
  if (!line) return ''
  const sentence = /^(.+?[.!?])(\s|$)/.exec(line)?.[1] ?? line
  return sentence.length > 220 ? `${sentence.slice(0, 217).trimEnd()}…` : sentence
}

export function buildJobLetter({ data, language, posting, company, role, now = new Date() }: JobLetterInput): CoverLetterData {
  const es = language === 'es'
  const { personalInfo } = data
  const target = company.trim()
  const position = role.trim()

  const latest = data.experiences.find((e) => !e.endDate.trim()) ?? data.experiences[0]
  const title = personalInfo.jobTitle.trim() || latest?.position.trim() || ''
  const years = yearsOfExperience(data.experiences, now)
  const achievement = latest ? firstAchievement(latest.description) : ''
  const covered = matchJob(posting, data).matched.slice(0, 5).map((k) => k.term)

  const paragraphs: string[] = []

  // 1. Who I am and what I'm applying for.
  const apply = es
    ? `Me dirijo a ustedes para presentar mi candidatura${position ? ` al puesto de ${position}` : ''}${target ? ` en ${target}` : ''}.`
    : `I am writing to apply${position ? ` for the ${position} position` : ''}${target ? ` at ${target}` : ''}.`
  const about = title
    ? es
      ? ` Soy ${title}${years >= 1 ? ` con ${years} ${years === 1 ? 'año' : 'años'} de experiencia` : ''}.`
      : ` I am a ${title}${years >= 1 ? ` with ${years} ${years === 1 ? 'year' : 'years'} of experience` : ''}.`
    : ''
  paragraphs.push(apply + about)

  // 2. A concrete result from the most recent role.
  if (latest && achievement) {
    const where = [latest.position.trim(), latest.company.trim()].filter(Boolean).join(es ? ' en ' : ' at ')
    paragraphs.push(es ? `En mi trayectoria reciente${where ? ` como ${where}` : ''}: ${achievement}` : `In my most recent role${where ? ` as ${where}` : ''}: ${achievement}`)
  }

  // 3. Overlap with the posting — only terms the CV really contains.
  if (covered.length > 0) {
    const list = joinList(covered, language)
    paragraphs.push(
      es
        ? `Al leer la oferta he visto que se valoran ${list}. Son ámbitos en los que trabajo y que puede ver reflejados en mi currículum.`
        : `Reading the posting, I noticed an emphasis on ${list}. These are areas I work in, as my resume shows.`,
    )
  }

  // 4. Close.
  paragraphs.push(
    es
      ? `Me gustaría comentarles con más detalle cómo puedo aportar${target ? ` al equipo de ${target}` : ' al equipo'}. Quedo a su disposición para una entrevista.`
      : `I would welcome the chance to discuss how I can contribute${target ? ` to the team at ${target}` : ' to your team'}. I am available for an interview at your convenience.`,
  )

  return {
    ...defaultCoverLetterData,
    personalInfo: { ...personalInfo },
    recipient: { companyName: target, hiringManagerName: '', role: position, address: '' },
    date: todayIso(now),
    subject: position ? (es ? `Candidatura al puesto de ${position}` : `Application for ${position}`) : '',
    greeting: es ? `Estimado equipo de selección${target ? ` de ${target}` : ''}:` : `Dear ${target ? `${target} ` : ''}Hiring Team,`,
    bodyParagraphs: paragraphs.map((text) => ({ id: crypto.randomUUID(), text })),
    closing: es ? 'Atentamente,' : 'Sincerely,',
    signatureName: personalInfo.fullName,
  }
}
