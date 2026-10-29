import { describe, expect, it } from 'vitest'
import { extractKeywords, matchJob } from './job-match'
import { defaultResumeData } from './document-normalize'
import type { ResumeData } from '@/types/resume'

const posting = `
Buscamos un Ingeniero de Software con experiencia en React y TypeScript.
Valorable conocimientos de Docker y AWS. Trabajarás con React, TypeScript y Node.js
en un equipo que usa metodologías ágiles. Se requiere inglés avanzado.
`

const cv = (over: Partial<ResumeData>): ResumeData => ({ ...defaultResumeData, ...over })

describe('extractKeywords', () => {
  it('keeps the technical terms and drops boilerplate and stopwords', () => {
    const terms = extractKeywords(posting).map((k) => k.term.toLowerCase())
    expect(terms).toEqual(expect.arrayContaining(['react', 'typescript', 'docker', 'aws']))
    expect(terms).not.toContain('experiencia')
    expect(terms).not.toContain('con')
  })

  it('ranks repeated terms first', () => {
    const [first, second] = extractKeywords(posting)
    expect(['react', 'typescript']).toContain(first.term.toLowerCase())
    expect(['react', 'typescript']).toContain(second.term.toLowerCase())
  })

  it('keeps recurring phrases together', () => {
    const terms = extractKeywords('machine learning engineer. We use machine learning daily.').map((k) => k.term.toLowerCase())
    expect(terms).toContain('machine learning')
  })

  it('handles empty input', () => {
    expect(extractKeywords('')).toEqual([])
  })
})

describe('matchJob', () => {
  it('reports covered and missing keywords', () => {
    const result = matchJob(posting, cv({ skills: ['React', 'TypeScript', 'Node.js'] }))
    expect(result.matched.map((k) => k.term.toLowerCase())).toEqual(expect.arrayContaining(['react', 'typescript']))
    expect(result.missing.map((k) => k.term.toLowerCase())).toEqual(expect.arrayContaining(['docker', 'aws']))
    expect(result.score).toBeGreaterThan(0)
    expect(result.score).toBeLessThan(100)
  })

  it('matches across accents and plurals', () => {
    const result = matchJob('Gestión de proyectos. Análisis de datos y bases de datos.', cv({ skills: ['Analisis', 'Base de datos'] }))
    const matched = result.matched.map((k) => k.term.toLowerCase())
    expect(matched).toEqual(expect.arrayContaining(['análisis', 'bases', 'datos']))
  })

  it('scores 100 when the CV mentions everything', () => {
    const result = matchJob('React TypeScript', cv({ summary: 'react y typescript' }))
    expect(result.score).toBe(100)
  })

  it('scores 0 for an empty posting', () => {
    expect(matchJob('', defaultResumeData)).toEqual({ score: 0, matched: [], missing: [] })
  })
})
