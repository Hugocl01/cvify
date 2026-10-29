import type { ResumeData } from '@/types/resume'

export interface Keyword {
  /** As it appeared in the job posting (first occurrence's casing). */
  term: string
  count: number
}

export interface JobMatch {
  /** 0–100: share of the posting's weighted keywords that already appear in the CV. */
  score: number
  matched: Keyword[]
  missing: Keyword[]
}

const STOPWORDS = new Set(`
a al algo ante antes como con contra cual cuando de del desde donde durante e el ella ellos en entre era eran es esa ese eso esta estar este esto estos fue ha han hasta hay la las le les lo los mas me mi mis mucho muy no nos nuestra nuestro nuestros o os otra otro para pero por porque que quien se ser si sin sobre su sus también tambien tanto te tiene tienen todo todos tu tus un una uno unos unas usted y ya
the a an and are as at be been but by can for from has have if in into is it its of on or our that their them then there these they this to was we were what when which who will with you your
`.split(/\s+/).filter(Boolean))

/** Boilerplate that appears in nearly every posting and says nothing about fit. */
const GENERIC_WORDS = `
experiencia experience trabajo work job puesto position empresa company equipo team años anos years año requisitos requirements ofrecemos offer buscamos looking valorable valorables plus conocimientos knowledge capacidad ability habilidades skills responsabilidades responsibilities funciones tareas role candidato candidate persona person incorporación incorporacion join mínimo minimo minimum preferred deseable nivel level buen buena good excelente excellent alto alta strong sólida solida solid proyectos proyecto project clientes cliente client oferta contrato jornada salario salary beneficios benefits valora valoran valorara requiere requerimos requerido required remoto remote híbrido hibrido presencial oportunidad opportunity responsable
`.split(/\s+/).filter(Boolean)

/** Lowercases and strips diacritics, keeping the characters that matter in tech terms (+ # . -). */
function normalize(text: string): string {
  return text.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
}

/** Crude plural/gender folding so "bases de datos" matches "base de datos". Applied to both sides. */
function stem(token: string): string {
  if (token.length > 5 && token.endsWith('es')) return token.slice(0, -2)
  if (token.length > 3 && token.endsWith('s')) return token.slice(0, -1)
  return token
}


// Compared by stem so singular and plural forms of a boilerplate word are both dropped.
const GENERIC = new Set(GENERIC_WORDS.map((word) => stem(normalize(word))))

function tokenize(text: string): { raw: string; norm: string }[] {
  // Keep the original casing alongside the normalized form, for display.
  const out: { raw: string; norm: string }[] = []
  const lowerOriginal = text.normalize('NFC')
  const re = /[\p{L}\p{N}][\p{L}\p{N}+#.\-/]*[\p{L}\p{N}+#]|[\p{L}\p{N}]/gu
  for (const match of lowerOriginal.matchAll(re)) {
    out.push({ raw: match[0], norm: normalize(match[0]) })
  }
  return out
}

const isUseful = (norm: string) =>
  norm.length >= 2 &&
  !STOPWORDS.has(norm) &&
  !GENERIC.has(stem(norm)) &&
  !/^\d+([.,]\d+)?$/.test(norm)

/**
 * Pulls the terms that matter out of a job posting: single words and recurring two-word
 * phrases, ranked by how often they appear. Purely lexical — no model, nothing leaves the browser.
 */
export function extractKeywords(posting: string, limit = 24): Keyword[] {
  const tokens = tokenize(posting)
  const unigrams = new Map<string, Keyword>()
  const bigrams = new Map<string, Keyword>()

  tokens.forEach((tok, i) => {
    if (isUseful(tok.norm) && tok.norm.length >= 3) {
      const key = stem(tok.norm)
      const entry = unigrams.get(key)
      if (entry) entry.count += 1
      else unigrams.set(key, { term: tok.raw, count: 1 })
    }
    const next = tokens[i + 1]
    if (next && isUseful(tok.norm) && isUseful(next.norm) && tok.norm.length >= 3 && next.norm.length >= 3) {
      const key = `${stem(tok.norm)} ${stem(next.norm)}`
      const entry = bigrams.get(key)
      if (entry) entry.count += 1
      else bigrams.set(key, { term: `${tok.raw} ${next.raw}`, count: 1 })
    }
  })

  // A recurring phrase replaces its words when they never occur on their own.
  const phrases = [...bigrams.entries()].filter(([, kw]) => kw.count >= 2)
  for (const [key, kw] of phrases) {
    for (const part of key.split(' ')) {
      const uni = unigrams.get(part)
      if (uni && uni.count <= kw.count) unigrams.delete(part)
    }
  }

  return [...phrases.map(([, kw]) => kw), ...unigrams.values()]
    .sort((a, b) => b.count - a.count)
    .slice(0, limit)
}

/** All the CV's text in one string, for matching. */
export function resumeText(data: ResumeData): string {
  const { personalInfo: p } = data
  return [
    p.jobTitle,
    data.summary,
    ...data.experiences.flatMap((e) => [e.position, e.company, e.description]),
    ...data.education.flatMap((e) => [e.degree, e.institution, e.description]),
    ...data.skills,
    ...data.languages.map((l) => l.name),
    ...data.certifications.flatMap((c) => [c.name, c.issuer]),
    ...data.projects.flatMap((pr) => [pr.name, pr.description, ...pr.technologies]),
    ...data.customSections.flatMap((s) => [s.title, ...s.items.flatMap((i) => [i.title, i.subtitle, i.description])]),
  ].join(' \n ')
}

function stemmedTokens(text: string): string[] {
  return tokenize(text).map((t) => stem(t.norm))
}

/** Compares a job posting against a CV and reports which of the posting's keywords the CV already covers. */
export function matchJob(posting: string, data: ResumeData): JobMatch {
  const keywords = extractKeywords(posting)
  if (keywords.length === 0) return { score: 0, matched: [], missing: [] }

  const cvTokens = stemmedTokens(resumeText(data))
  const cvSet = new Set(cvTokens)
  const cvJoined = ` ${cvTokens.join(' ')} `

  const matched: Keyword[] = []
  const missing: Keyword[] = []
  for (const kw of keywords) {
    const parts = stemmedTokens(kw.term)
    const found = parts.length === 1 ? cvSet.has(parts[0]) : cvJoined.includes(` ${parts.join(' ')} `)
    ;(found ? matched : missing).push(kw)
  }

  const weight = (kw: Keyword) => Math.min(kw.count, 3)
  const total = keywords.reduce((sum, kw) => sum + weight(kw), 0)
  const hit = matched.reduce((sum, kw) => sum + weight(kw), 0)
  return { score: Math.round((hit / total) * 100), matched, missing }
}

