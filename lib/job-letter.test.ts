import { describe, expect, it } from 'vitest'
import { buildJobLetter, yearsOfExperience } from './job-letter'
import { defaultResumeData } from './document-normalize'
import type { ResumeData } from '@/types/resume'

const NOW = new Date(2026, 9, 29)
const cv: ResumeData = {
  ...defaultResumeData,
  personalInfo: { ...defaultResumeData.personalInfo, fullName: 'Ana Ruiz', jobTitle: 'Ingeniera de datos' },
  experiences: [
    { id: '1', company: 'Acme', position: 'Ingeniera de datos', startDate: '2021-03', endDate: '', description: '• Reduje el coste de los pipelines un 40 % con Spark. Más detalles aquí.' },
    { id: '2', company: 'Globex', position: 'Analista', startDate: '2018-01', endDate: '2021-02', description: 'Informes.' },
  ],
  skills: ['Spark', 'Python', 'SQL'],
}

describe('yearsOfExperience', () => {
  it('counts whole years from the earliest start', () => {
    expect(yearsOfExperience(cv.experiences, NOW)).toBe(8)
    expect(yearsOfExperience([], NOW)).toBe(0)
  })
})

describe('buildJobLetter', () => {
  const posting = 'Buscamos ingeniero de datos con Spark, Python y Kubernetes para nuestros pipelines.'
  const letter = buildJobLetter({ data: cv, language: 'es', posting, company: 'Initech', role: 'Ingeniera de datos sénior', now: NOW })
  const text = letter.bodyParagraphs.map((p) => p.text).join('\n')

  it('addresses the company and role', () => {
    expect(letter.recipient).toMatchObject({ companyName: 'Initech', role: 'Ingeniera de datos sénior' })
    expect(letter.subject).toBe('Candidatura al puesto de Ingeniera de datos sénior')
    expect(letter.greeting).toBe('Estimado equipo de selección de Initech:')
    expect(letter.signatureName).toBe('Ana Ruiz')
    expect(letter.date).toBe('2026-10-29')
  })

  it('uses real facts from the CV', () => {
    expect(text).toContain('8 años de experiencia')
    expect(text).toContain('Reduje el coste de los pipelines un 40 % con Spark.')
    expect(text).not.toContain('Más detalles aquí')
  })

  it('mentions only the posting’s terms that the CV covers', () => {
    expect(text).toMatch(/Spark/)
    expect(text).not.toMatch(/Kubernetes/)
  })

  it('works in English and without a company or role', () => {
    const en = buildJobLetter({ data: cv, language: 'en', posting: '', company: '', role: '', now: NOW })
    expect(en.greeting).toBe('Dear Hiring Team,')
    expect(en.subject).toBe('')
    expect(en.bodyParagraphs.map((p) => p.text).join(' ')).toContain('I am writing to apply.')
  })

  it('still produces a usable letter from an empty CV', () => {
    const empty = buildJobLetter({ data: defaultResumeData, language: 'es', posting: '', company: 'X', role: 'Y', now: NOW })
    expect(empty.bodyParagraphs.length).toBeGreaterThanOrEqual(2)
  })
})
