import type { ResumeData, ResumeSettings } from '@/types/resume'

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

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function monthValue(v: string): number {
  const [y, m] = v.split('-').map(Number)
  return y && m ? y * 12 + m : 0
}

/**
 * Lightweight, offline heuristic review of a CV. Not a real ATS, but it catches
 * the mistakes that most often sink one: missing contact data, no summary,
 * undated or impossibly-dated jobs, thin descriptions, no quantified results.
 */
export function analyzeResume(data: ResumeData, settings: ResumeSettings): ResumeAnalysis {
  const { personalInfo: p, summary, experiences, education, skills } = data
  const checks: AnalysisCheck[] = []
  const add = (id: string, label: string, status: CheckStatus, detail: string) =>
    checks.push({ id, label, status, detail })

  // Contact
  if (!p.email.trim()) add('email', 'Email', 'fail', 'Falta el email de contacto.')
  else if (!EMAIL_RE.test(p.email.trim())) add('email', 'Email', 'warn', 'El email no parece válido.')
  else if (/ejemplo\.com$/i.test(p.email.trim())) add('email', 'Email', 'warn', 'Parece un email de ejemplo, no uno real.')
  else add('email', 'Email', 'ok', 'Email de contacto presente.')

  add('phone', 'Teléfono', p.phone.trim() ? 'ok' : 'warn',
    p.phone.trim() ? 'Teléfono presente.' : 'Añade un teléfono de contacto.')
  add('location', 'Ubicación', p.location.trim() ? 'ok' : 'warn',
    p.location.trim() ? 'Ubicación presente.' : 'Indica al menos la ciudad y el país.')
  add('title', 'Puesto / cargo', p.jobTitle.trim() ? 'ok' : 'warn',
    p.jobTitle.trim() ? 'Tienes un titular profesional.' : 'Añade un titular (p. ej. "Analista de Datos").')

  // Summary
  const sl = summary.trim().length
  if (sl === 0) add('summary', 'Perfil profesional', 'warn', 'No tienes un resumen. Ayuda al lector en los primeros 5 segundos.')
  else if (sl < 40) add('summary', 'Perfil profesional', 'warn', 'El resumen es muy corto; procura que tenga entre 2 y 4 frases.')
  else if (sl > 600) add('summary', 'Perfil profesional', 'warn', 'El resumen es largo; redúcelo a lo esencial.')
  else add('summary', 'Perfil profesional', 'ok', 'Resumen con buena extensión.')

  // Experience
  if (experiences.length === 0) {
    add('exp', 'Experiencia', 'fail', 'No hay experiencia cargada.')
  } else {
    const undated = experiences.filter((e) => !e.startDate).length
    const badRange = experiences.filter(
      (e) => e.startDate && e.endDate && monthValue(e.endDate) < monthValue(e.startDate),
    ).length
    const thin = experiences.filter((e) => e.description.trim().length < 40).length
    const quantified = experiences.some((e) => /\d/.test(e.description))
    const missingRole = experiences.filter((e) => !e.position.trim() || !e.company.trim()).length

    if (missingRole > 0) add('exp-role', 'Cargos y empresas', 'fail', `${missingRole} experiencia(s) sin cargo o empresa.`)
    else add('exp-role', 'Cargos y empresas', 'ok', 'Todas las experiencias tienen cargo y empresa.')

    if (undated > 0) add('exp-dates', 'Fechas de experiencia', 'fail', `${undated} experiencia(s) sin fecha de inicio.`)
    else if (badRange > 0) add('exp-dates', 'Fechas de experiencia', 'fail', `${badRange} experiencia(s) terminan antes de empezar.`)
    else add('exp-dates', 'Fechas de experiencia', 'ok', 'Fechas completas y coherentes.')

    if (thin > 0) add('exp-desc', 'Descripciones', 'warn', `${thin} experiencia(s) con descripción muy breve o vacía.`)
    else add('exp-desc', 'Descripciones', 'ok', 'Todas las experiencias están descritas.')

    add('exp-metrics', 'Resultados cuantificados', quantified ? 'ok' : 'warn',
      quantified ? 'Al menos una descripción incluye números.' : 'Añade métricas (%, importes, volúmenes) a tus logros.')
  }

  // Education & skills
  add('edu', 'Educación', education.length > 0 ? 'ok' : 'warn',
    education.length > 0 ? 'Formación cargada.' : 'Añade tu formación académica.')

  if (skills.length === 0) add('skills', 'Habilidades', 'fail', 'No hay habilidades; los ATS filtran por palabras clave.')
  else if (skills.length < 5) add('skills', 'Habilidades', 'warn', 'Pocas habilidades; procura tener entre 6 y 12 relevantes para el puesto.')
  else if (skills.length > 25) add('skills', 'Habilidades', 'warn', 'Demasiadas habilidades; prioriza las más relevantes.')
  else add('skills', 'Habilidades', 'ok', `${skills.length} habilidades cargadas.`)

  // Template / photo interaction
  const isAtsTemplate = settings.template.startsWith('ats-') || settings.template === 'monochrome'
  if (isAtsTemplate && p.photo) {
    add('photo', 'Foto en plantilla ATS', 'warn', 'Has elegido una plantilla pensada para ATS: muchos sistemas no procesan la foto. Considera quitarla.')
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
