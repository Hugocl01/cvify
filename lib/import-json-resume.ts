import { defaultResumeData } from '@/lib/document-normalize'
import type { ContentLanguage, Language, ResumeData } from '@/types/resume'

/**
 * Converts a JSON Resume (https://jsonresume.org/schema) into CVify's structure. JSON Resume is the
 * closest thing to a standard interchange format for CVs, so supporting it makes CVify a good
 * citizen: people can bring a CV in from other tools.
 */

type Json = Record<string, unknown>
const obj = (v: unknown): Json => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Json) : {})
const arr = (v: unknown): Json[] => (Array.isArray(v) ? v.map(obj) : [])
const str = (v: unknown): string => (typeof v === 'string' ? v.trim() : '')
const strs = (v: unknown): string[] => (Array.isArray(v) ? v.map(str).filter(Boolean) : [])

export function isJsonResume(value: unknown): boolean {
  const o = obj(value)
  return o.app !== 'cvify' && typeof o.basics === 'object' && o.basics !== null
}

/** "2020-03-15" / "2020-03" / "2020" → "2020-03" (year only → January); anything else → "". */
function month(date: unknown): string {
  const m = /^(\d{4})(?:-(\d{2}))?/.exec(str(date))
  if (!m) return ''
  const mm = m[2] && +m[2] >= 1 && +m[2] <= 12 ? m[2] : '01'
  return `${m[1]}-${mm}`
}

const LEVELS: [RegExp, Language['level']][] = [
  [/native|bilingual|nativo|mother/i, 'Nativo'],
  [/\bc2\b|proficien/i, 'C2'],
  [/\bc1\b|fluent|advanced|fluido|avanzado|full professional/i, 'C1'],
  [/\bb2\b|upper|professional working|intermedio/i, 'B2'],
  [/\bb1\b|intermediate|limited working/i, 'B1'],
  [/\ba2\b|elementary|elemental|basic|básico/i, 'A2'],
  [/\ba1\b|beginner|principiante/i, 'A1'],
]

const withHighlights = (summary: unknown, highlights: unknown) =>
  [str(summary), ...strs(highlights).map((h) => `• ${h}`)].filter(Boolean).join('\n')

export function convertJsonResume(input: unknown, language: ContentLanguage = 'es'): { name: string; data: ResumeData } {
  const root = obj(input)
  const basics = obj(root.basics)
  const location = obj(basics.location)
  const profiles = arr(basics.profiles)
  const linkedin = profiles.find((p) => /linkedin/i.test(str(p.network)))

  const skills: string[] = []
  for (const skill of arr(root.skills)) {
    const keywords = strs(skill.keywords)
    for (const item of keywords.length > 0 ? keywords : [str(skill.name)]) {
      if (item && !skills.some((s) => s.toLowerCase() === item.toLowerCase())) skills.push(item)
    }
  }

  const extra = (key: string, title: string, subtitleKey: string, dateKey: string, descKey: string) => ({
    id: crypto.randomUUID(),
    title,
    items: arr(root[key]).map((item) => ({
      id: crypto.randomUUID(),
      title: str(item.title) || str(item.name) || str(item.position) || str(item.organization),
      subtitle: str(item[subtitleKey]),
      date: month(item[dateKey]),
      description: withHighlights(item[descKey], item.highlights),
    })),
  })
  const t = language === 'es'
  const customSections = [
    extra('volunteer', t ? 'Voluntariado' : 'Volunteering', 'organization', 'startDate', 'summary'),
    extra('awards', t ? 'Premios' : 'Awards', 'awarder', 'date', 'summary'),
    extra('publications', t ? 'Publicaciones' : 'Publications', 'publisher', 'releaseDate', 'summary'),
  ].filter((section) => section.items.length > 0)

  const data: ResumeData = {
    ...defaultResumeData,
    personalInfo: {
      ...defaultResumeData.personalInfo,
      fullName: str(basics.name),
      jobTitle: str(basics.label),
      email: str(basics.email),
      phone: str(basics.phone),
      location: [str(location.city), str(location.region), str(location.countryCode)].filter(Boolean).join(', '),
      website: str(basics.url),
      linkedin: str(linkedin?.url) || str(linkedin?.username),
      photo: null,
    },
    summary: str(basics.summary),
    experiences: arr(root.work).map((job) => ({
      id: crypto.randomUUID(),
      company: str(job.name) || str(job.company),
      position: str(job.position),
      startDate: month(job.startDate),
      endDate: month(job.endDate),
      description: withHighlights(job.summary, job.highlights),
    })),
    education: arr(root.education).map((edu) => ({
      id: crypto.randomUUID(),
      institution: str(edu.institution),
      degree: [str(edu.studyType), str(edu.area)].filter(Boolean).join(', '),
      startDate: month(edu.startDate),
      endDate: month(edu.endDate),
      description: strs(edu.courses).join(', '),
    })),
    skills: skills.slice(0, 40),
    languages: arr(root.languages)
      .filter((l) => str(l.language))
      .map((l) => ({ id: crypto.randomUUID(), name: str(l.language), level: LEVELS.find(([re]) => re.test(str(l.fluency)))?.[1] ?? 'B2' })),
    certifications: arr(root.certificates).map((c) => ({
      id: crypto.randomUUID(),
      name: str(c.name),
      issuer: str(c.issuer),
      date: month(c.date),
      url: str(c.url),
    })),
    projects: arr(root.projects).map((p) => ({
      id: crypto.randomUUID(),
      name: str(p.name),
      description: withHighlights(p.description, p.highlights),
      url: str(p.url),
      technologies: strs(p.keywords),
    })),
    customSections,
  }

  return { name: data.personalInfo.fullName, data }
}
