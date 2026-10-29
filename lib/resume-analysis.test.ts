import { describe, it, expect } from 'vitest'
import { analyzeResume } from './resume-analysis'
import type { ResumeData, ResumeSettings, Experience } from '@/types/resume'

function emptyData(overrides: Partial<ResumeData> = {}): ResumeData {
  return {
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
    sectionOrder: ['experience', 'education', 'skills', 'languages', 'certifications', 'projects'],
    ...overrides,
  }
}

function baseSettings(overrides: Partial<ResumeSettings> = {}): ResumeSettings {
  return {
    template: 'linkedin',
    primaryColor: '#0A66C2',
    fontFamily: 'sans',
    fontScale: 100,
    lineHeight: 1.5,
    contentLanguage: 'es',
    spacing: 100,
    pageBreaks: [],
    ...overrides,
  }
}

function makeExperience(overrides: Partial<Experience> = {}): Experience {
  return {
    id: 'exp-1',
    company: 'Acme',
    position: 'Ingeniera de Software',
    startDate: '2020-01',
    endDate: '2022-06',
    description: 'Lideré la migración del backend, reduciendo la latencia p95 en un 40%.',
    ...overrides,
  }
}

// Stub translator: analyzeResume only cares that a string comes back, the
// tests below assert on check `id`/`status`, never on the translated text.
function t(key: string, values?: Record<string, string | number>): string {
  return values ? `${key}:${JSON.stringify(values)}` : key
}

describe('analyzeResume', () => {
  it('scores a fully empty CV low, with fail-level checks for required data', () => {
    const { score, checks } = analyzeResume(emptyData(), baseSettings(), t)
    expect(score).toBeLessThan(50)
    const byId = Object.fromEntries(checks.map((c) => [c.id, c.status]))
    expect(byId.email).toBe('fail')
    expect(byId.exp).toBe('fail')
    expect(byId.skills).toBe('fail')
  })

  it('scores a complete, well-formed CV highly with no fail-level checks', () => {
    const data = emptyData({
      personalInfo: {
        fullName: 'Ana Pérez',
        jobTitle: 'Ingeniera de Software Senior',
        email: 'ana.perez@correo.com',
        phone: '+34 600 000 000',
        location: 'Madrid, España',
        website: '',
        linkedin: 'linkedin.com/in/anaperez',
        photo: null,
      },
      summary:
        'Ingeniera de software con más de 8 años de experiencia construyendo plataformas de alto tráfico, ' +
        'especializada en rendimiento de backend y sistemas de pagos.',
      experiences: [makeExperience()],
      education: [
        { id: 'edu-1', institution: 'Universidad Complutense', degree: 'Ingeniería Informática', startDate: '2012-09', endDate: '2016-06', description: '' },
      ],
      skills: ['TypeScript', 'React', 'Node.js', 'PostgreSQL', 'AWS', 'Docker'],
    })

    const { score, checks } = analyzeResume(data, baseSettings(), t)
    expect(checks.some((c) => c.status === 'fail')).toBe(false)
    expect(score).toBeGreaterThanOrEqual(90)
  })

  it('flags an example.com email as a warning, not a hard failure', () => {
    const data = emptyData({ personalInfo: { ...emptyData().personalInfo, email: 'juan@ejemplo.com' } })
    const check = analyzeResume(data, baseSettings(), t).checks.find((c) => c.id === 'email')
    expect(check?.status).toBe('warn')
  })

  it('flags an experience whose end date is before its start date', () => {
    const data = emptyData({
      experiences: [makeExperience({ startDate: '2022-01', endDate: '2020-01' })],
    })
    const check = analyzeResume(data, baseSettings(), t).checks.find((c) => c.id === 'exp-dates')
    expect(check?.status).toBe('fail')
  })

  it('warns about a photo on an ATS-oriented template, and not otherwise', () => {
    const data = emptyData({
      personalInfo: { ...emptyData().personalInfo, photo: 'data:image/png;base64,xxx' },
    })
    const onAts = analyzeResume(data, baseSettings({ template: 'ats-basic' }), t).checks.find((c) => c.id === 'photo')
    const onLinkedin = analyzeResume(data, baseSettings({ template: 'linkedin' }), t).checks.find((c) => c.id === 'photo')
    expect(onAts?.status).toBe('warn')
    expect(onLinkedin).toBeUndefined()
  })

  it('sorts checks worst-first (fail, then warn, then ok)', () => {
    const { checks } = analyzeResume(emptyData(), baseSettings(), t)
    const order: Record<string, number> = { fail: 0, warn: 1, ok: 2 }
    const ranks = checks.map((c) => order[c.status])
    expect(ranks).toEqual([...ranks].sort((a, b) => a - b))
  })
})
