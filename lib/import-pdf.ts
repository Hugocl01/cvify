import { defaultResumeData } from '@/lib/document-normalize'
import type { Certification, Education, Experience, Language, Project, ResumeData } from '@/types/resume'

/**
 * Turns the text lines of a CV (as pulled out of a PDF) into CVify's structure. It is a
 * best-effort heuristic — CV layouts are wildly different — tuned for the two cases that
 * matter most: LinkedIn's "Save to PDF" export and a conventional single-column CV, in
 * Spanish or English. The caller always shows the result for review rather than trusting it.
 */

type SectionKey = 'summary' | 'experience' | 'education' | 'skills' | 'languages' | 'certifications' | 'projects' | 'contact'

const HEADINGS: Record<SectionKey, string[]> = {
  summary: ['summary', 'about', 'about me', 'profile', 'professional summary', 'extracto', 'acerca de', 'sobre mi', 'perfil', 'perfil profesional', 'resumen', 'resumen profesional'],
  experience: ['experience', 'work experience', 'professional experience', 'employment', 'employment history', 'work history', 'experiencia', 'experiencia laboral', 'experiencia profesional', 'trayectoria profesional'],
  education: ['education', 'academic background', 'educacion', 'formacion', 'formacion academica', 'estudios', 'educacion y formacion'],
  skills: ['skills', 'top skills', 'key skills', 'technical skills', 'core skills', 'habilidades', 'aptitudes principales', 'aptitudes', 'competencias', 'conocimientos', 'habilidades tecnicas'],
  languages: ['languages', 'idiomas'],
  certifications: ['certifications', 'licenses & certifications', 'licenses and certifications', 'certificates', 'certificaciones', 'licencias y certificaciones', 'cursos', 'cursos y certificaciones'],
  projects: ['projects', 'personal projects', 'proyectos', 'proyectos personales'],
  contact: ['contact', 'contact info', 'contacto', 'informacion de contacto'],
}

const strip = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[:：]+$/, '').replace(/\s+/g, ' ').trim()

const HEADING_LOOKUP = new Map<string, SectionKey>(
  (Object.entries(HEADINGS) as [SectionKey, string[]][]).flatMap(([key, names]) => names.map((n) => [strip(n), key] as const)),
)

const MONTHS: Record<string, number> = {
  jan: 1, january: 1, ene: 1, enero: 1, feb: 2, february: 2, febrero: 2, mar: 3, march: 3, marzo: 3,
  apr: 4, april: 4, abr: 4, abril: 4, may: 5, mayo: 5, jun: 6, june: 6, junio: 6, jul: 7, july: 7, julio: 7,
  aug: 8, august: 8, ago: 8, agosto: 8, sep: 9, sept: 9, september: 9, septiembre: 9, setiembre: 9,
  oct: 10, october: 10, octubre: 10, nov: 11, november: 11, noviembre: 11, dec: 12, december: 12, dic: 12, diciembre: 12,
}

const PRESENT = /^(present|current|now|today|actualidad|actual|presente|hoy|ahora|actualmente)$/i

/** "Marzo de 2020", "Mar 2020", "03/2020", "2020" → "2020-03" (year-only → January). */
export function parseDate(raw: string): string | null {
  const text = strip(raw).replace(/\bde\b/g, ' ').replace(/\s+/g, ' ').trim()
  let m = text.match(/^(\d{1,2})[/.-](\d{4})$/)
  if (m && +m[1] >= 1 && +m[1] <= 12) return `${m[2]}-${m[1].padStart(2, '0')}`
  m = text.match(/^([a-z]+)\.?\s+(\d{4})$/)
  if (m && MONTHS[m[1]]) return `${m[2]}-${String(MONTHS[m[1]]).padStart(2, '0')}`
  m = text.match(/^(\d{4})$/)
  if (m) return `${m[1]}-01`
  return null
}

const DATE_TOKEN = String.raw`(?:[A-Za-zÀ-ÿ]{3,10}\.?\s+(?:de\s+)?\d{4}|\d{1,2}[/.-]\d{4}|\d{4})`
// A dash, or a word: "2019 to 2021", "Enero 2019 a Marzo 2021", "2019 hasta la actualidad". Words need spaces
// around them so they can't be read out of the middle of another word.
const RANGE_SEPARATOR = String.raw`(?:\s*[-–—]+\s*|\s+(?:to|until|a|al|hasta(?:\s+(?:la|el))?)\s+)`
const RANGE_RE = new RegExp(String.raw`\(?\s*(${DATE_TOKEN})${RANGE_SEPARATOR}(${DATE_TOKEN}|[A-Za-zÀ-ÿ]+)\s*\)?(?:\s*·?\s*\(?\d+\s*(?:years?|yrs?|años?|meses|months?|mos?)(?:\s*\d+\s*(?:months?|mos?|meses))?\)?)?`, 'i')

interface DateRange {
  start: string
  end: string
  /** The line with the range (and any duration suffix) removed. */
  rest: string
}

function findRange(line: string): DateRange | null {
  const m = line.match(RANGE_RE)
  if (!m) return null
  const start = parseDate(m[1])
  if (!start) return null
  const endRaw = m[2].trim()
  const end = PRESENT.test(endRaw) ? '' : parseDate(endRaw)
  if (end === null) return null
  const rest = (line.slice(0, m.index) + ' ' + line.slice((m.index ?? 0) + m[0].length)).replace(/[·|•\-–—,(]+\s*$/g, '').replace(/^\s*[·|•\-–—,)]+/g, '').replace(/\s+/g, ' ').trim()
  return { start, end, rest }
}

const EMAIL_RE = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/
const PHONE_RE = /(?:\+\d{1,3}[\s.-]?)?(?:\(?\d{2,4}\)?[\s.-]?){2,4}\d{2,4}/
const LINKEDIN_RE = /(?:https?:\/\/)?(?:[a-z]{2,3}\.)?linkedin\.com\/in\/[\w%-]+/i
const URL_RE = /(?:https?:\/\/|www\.)[^\s)]+/i

const looksLikeContact = (line: string) => EMAIL_RE.test(line) || LINKEDIN_RE.test(line) || URL_RE.test(line) || (/\d{6,}/.test(line.replace(/\D/g, '')) && PHONE_RE.test(line) && line.length < 30)
const isPageNoise = (line: string) => /^page \d+ of \d+$/i.test(line) || /^p[áa]gina \d+ de \d+$/i.test(line) || /^\d+\s*\/\s*\d+$/.test(line)
// "City, Region, Country" — requiring a comma keeps short job titles ("Data analyst") from being read as places.
const looksLikeLocation = (line: string) => line.length < 60 && !/\d/.test(line) && /^[\p{L}][\p{L} .'-]*(,\s*[\p{L}][\p{L} .'-]*)+$/u.test(line)

const cleanBullet = (line: string) => line.replace(/^[\s•·▪■●◦‣⁃*-]+/, '').trim()
const newId = () => crypto.randomUUID()

function splitSections(lines: string[]): { head: string[]; sections: Map<SectionKey, string[]> } {
  const head: string[] = []
  const sections = new Map<SectionKey, string[]>()
  let current: SectionKey | null = null
  for (const line of lines) {
    const key = HEADING_LOOKUP.get(strip(line))
    if (key) {
      current = key
      if (!sections.has(key)) sections.set(key, [])
      continue
    }
    if (current) sections.get(current)!.push(line)
    else head.push(line)
  }
  return { head, sections }
}

function splitTitle(text: string): { first: string; second: string } {
  const separators = [' | ', ' · ', ' — ', ' – ', ' - ', ' at ', ' en ', ' @ ']
  for (const sep of separators) {
    const i = text.indexOf(sep)
    if (i > 0) return { first: text.slice(0, i).trim(), second: text.slice(i + sep.length).trim() }
  }
  return { first: text.trim(), second: '' }
}

interface Entry {
  range: DateRange
  /** Lines immediately before the date line that belong to this entry's title. */
  title: string[]
  /** Lines after the date line, up to the next entry's title. */
  body: string[]
}

/** A short line that doesn't read like a sentence is plausibly a job title, company or school. */
const isTitleLike = (line: string) => line.length <= 90 && !/[.!?;:]$/.test(line.trim()) && !/^[•·▪■●◦‣⁃*-]\s/.test(line.trim())

/**
 * Anchors entries on their date lines. The up-to-two short lines above a date line are its title;
 * everything between a date line and the next entry's title is its body.
 */
function parseEntries(lines: string[], ownLinePrecedingLines = 0): Entry[] {
  const anchors: { index: number; range: DateRange; titleStart: number }[] = []
  lines.forEach((line, index) => {
    const range = findRange(line)
    if (range) anchors.push({ index, range, titleStart: index })
  })
  if (anchors.length === 0) return []

  anchors.forEach((anchor, n) => {
    // A date line with text left over ("Engineer — Acme  2019–2022") carries its own title.
    const own = anchor.range.rest !== ''
    const reach = own ? ownLinePrecedingLines : 2
    const floor = n === 0 ? 0 : anchors[n - 1].index + 1
    let start = anchor.index
    while (start > floor && anchor.index - start < reach && isTitleLike(lines[start - 1])) start--
    anchor.titleStart = start
  })

  return anchors.map((anchor, n) => {
    const title = lines.slice(anchor.titleStart, anchor.index)
    if (anchor.range.rest) title.push(anchor.range.rest)
    const bodyEnd = anchors[n + 1] ? Math.max(anchor.index + 1, anchors[n + 1].titleStart) : lines.length
    return { range: anchor.range, title: title.map(cleanBullet).filter(Boolean), body: lines.slice(anchor.index + 1, bodyEnd) }
  })
}

function entryDescription(body: string[]): string {
  const lines = body.map(cleanBullet).filter(Boolean)
  if (lines.length > 0 && looksLikeLocation(lines[0])) lines.shift()
  return lines.join('\n')
}

function parseExperience(lines: string[], companyFirst: boolean): Experience[] {
  return parseEntries(lines).map(({ range, title, body }) => {
    let company = ''
    let position = ''
    if (title.length >= 2) {
      ;[company, position] = companyFirst ? [title[title.length - 2], title[title.length - 1]] : [title[title.length - 1], title[title.length - 2]]
    } else if (title.length === 1) {
      const { first, second } = splitTitle(title[0])
      ;[position, company] = [first, second]
    }
    return { id: newId(), company, position, startDate: range.start, endDate: range.end, description: entryDescription(body) }
  })
}

function parseEducation(lines: string[]): Education[] {
  // LinkedIn puts the school on its own line above "Degree · (years)"; a conventional CV often has it all on one line.
  return parseEntries(lines, 1).map(({ range, title, body }) => {
    let institution = ''
    let degree = ''
    if (title.length >= 2) [institution, degree] = [title[0], title[title.length - 1]]
    else if (title.length === 1) [degree, institution] = [splitTitle(title[0]).first, splitTitle(title[0]).second]
    return { id: newId(), institution, degree, startDate: range.start, endDate: range.end, description: entryDescription(body) }
  })
}

function parseSkills(lines: string[]): string[] {
  const out: string[] = []
  for (const line of lines.map(cleanBullet)) {
    for (const part of line.split(/[,;•·|]/)) {
      const skill = part.trim()
      if (skill && skill.length <= 40 && !out.some((s) => s.toLowerCase() === skill.toLowerCase())) out.push(skill)
    }
  }
  return out.slice(0, 30)
}

const LEVELS: [RegExp, Language['level']][] = [
  [/\b(native|bilingual|nativo|biling)/i, 'Nativo'],
  [/\b(c2)\b/i, 'C2'], [/\b(c1)\b/i, 'C1'], [/\b(b2)\b/i, 'B2'], [/\b(b1)\b/i, 'B1'], [/\b(a2)\b/i, 'A2'], [/\b(a1)\b/i, 'A1'],
  [/full professional|profesional completa|avanzado|advanced|fluent|fluido/i, 'C1'],
  [/professional working|profesional limitada|intermedio|intermediate/i, 'B2'],
  [/limited working|b[aá]sico|basic/i, 'B1'],
  [/elementary|elemental/i, 'A2'],
]

function parseLanguages(lines: string[]): Language[] {
  const out: Language[] = []
  for (const raw of lines.map(cleanBullet).filter(Boolean)) {
    const paren = raw.match(/^(.*?)\s*[(:\-–—]\s*(.*?)\)?$/)
    const name = (paren ? paren[1] : raw).trim()
    if (!name || name.length > 30) continue
    const levelText = paren ? paren[2] : raw
    const level = LEVELS.find(([re]) => re.test(levelText))?.[1] ?? 'B2'
    out.push({ id: newId(), name, level })
  }
  return out.slice(0, 8)
}

const parseCertifications = (lines: string[]): Certification[] =>
  lines
    .map(cleanBullet)
    .filter((l) => l.length > 2 && l.length < 120 && !findRange(l))
    .slice(0, 12)
    .map((name) => ({ id: newId(), name, issuer: '', date: '', url: '' }))

const parseProjects = (lines: string[]): Project[] =>
  lines
    .map(cleanBullet)
    .filter((l) => l.length > 2 && l.length < 80 && !findRange(l))
    .slice(0, 8)
    .map((name) => ({ id: newId(), name, description: '', url: '', technologies: [] }))

export interface ImportedResume {
  data: ResumeData
  /** Short facts about what was found, so the UI can tell the user what to double-check. */
  found: { experiences: number; education: number; skills: number }
  isLinkedIn: boolean
}

const MAIN_SECTIONS: SectionKey[] = ['summary', 'experience', 'education']

export function parseResumeText(rawLines: string[]): ImportedResume {
  const lines = rawLines.map((l) => l.replace(/\s+/g, ' ').trim()).filter((l) => l && !isPageNoise(l))
  const allText = lines.join('\n')

  const firstMain = lines.findIndex((l) => {
    const key = HEADING_LOOKUP.get(strip(l))
    return key !== undefined && MAIN_SECTIONS.includes(key)
  })
  const hasSidebar = lines.some((l) => HEADING_LOOKUP.get(strip(l)) === 'contact') || /top skills|aptitudes principales/i.test(allText)

  // LinkedIn's PDF lists its left column (contact, skills, languages…) *before* the person's name,
  // so the identity block is the few lines right above the first main section, not the top of the file.
  const identityIdx = new Set<number>()
  if (hasSidebar && firstMain > 0) {
    for (let i = firstMain - 1; i >= 0 && identityIdx.size < 3; i--) {
      if (HEADING_LOOKUP.has(strip(lines[i])) || lines[i].includes('(') || looksLikeContact(lines[i])) break
      identityIdx.add(i)
    }
  }
  const identityLines = [...identityIdx].sort((a, b) => a - b).map((i) => lines[i])
  const { head, sections } = splitSections(lines.filter((_, i) => !identityIdx.has(i)))

  const contactLines = [...(sections.get('contact') ?? []), ...head]
  const isLinkedIn = hasSidebar || (/linkedin\.com\/in\//i.test(allText) && sections.has('skills'))

  const email = allText.match(EMAIL_RE)?.[0] ?? ''
  const linkedin = allText.match(LINKEDIN_RE)?.[0] ?? ''
  const website = (allText.match(new RegExp(URL_RE, 'gi')) ?? []).find((u) => !/linkedin\.com/i.test(u) && !EMAIL_RE.test(u)) ?? ''

  // Contact details often share one line ("mail · phone · city"): look at each piece on its own.
  const pieces = contactLines.flatMap((l) => l.split(/\s[·|•]\s|\s-\s(?=\+|\d)/)).map((p) => p.trim()).filter(Boolean)
  const phone = pieces.find((p) => !EMAIL_RE.test(p) && !URL_RE.test(p) && PHONE_RE.test(p) && p.replace(/\D/g, '').length >= 8 && p.length < 30)?.match(PHONE_RE)?.[0].trim() ?? ''

  const identity = (hasSidebar ? identityLines : head).filter((l) => !looksLikeContact(l) && !HEADING_LOOKUP.has(strip(l)))
  const fullName = identity.find((l) => l.length < 60 && l.split(' ').length <= 6) ?? ''
  const afterName = identity.slice(identity.indexOf(fullName) + 1)
  const jobTitle = afterName.find((l) => l.length < 100 && !looksLikeLocation(l)) ?? ''
  const location =
    afterName.find((l) => looksLikeLocation(l)) ??
    pieces.find((p) => !EMAIL_RE.test(p) && !URL_RE.test(p) && !PHONE_RE.test(p) && p.length < 40 && !identity.includes(p) && /^[\p{L}][\p{L} .'-]*$/u.test(p)) ??
    ''

  const data: ResumeData = {
    ...defaultResumeData,
    personalInfo: { ...defaultResumeData.personalInfo, fullName, jobTitle, email, phone, location, website, linkedin },
    summary: (sections.get('summary') ?? []).map(cleanBullet).join(' ').slice(0, 700),
    experiences: parseExperience(sections.get('experience') ?? [], isLinkedIn),
    education: parseEducation(sections.get('education') ?? []),
    skills: parseSkills(sections.get('skills') ?? []),
    languages: parseLanguages(sections.get('languages') ?? []),
    certifications: parseCertifications(sections.get('certifications') ?? []),
    projects: parseProjects(sections.get('projects') ?? []),
  }

  return {
    data,
    found: { experiences: data.experiences.length, education: data.education.length, skills: data.skills.length },
    isLinkedIn,
  }
}
