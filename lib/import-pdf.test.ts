import { describe, expect, it } from 'vitest'
import { parseDate, parseResumeText } from './import-pdf'

const LINKEDIN_EN = `
Contact
daniel.ortega@example.com
www.linkedin.com/in/danielortega (LinkedIn)
Top Skills
React
TypeScript
Node.js
Languages
English (Native or Bilingual)
Spanish (Full Professional)
Daniel Ortega
Senior Software Engineer
Madrid, Community of Madrid, Spain
Summary
Engineer focused on building accessible web products used by thousands of people.
Experience
Acme Labs
Senior Software Engineer
March 2021 - Present (3 years 8 months)
Madrid, Spain
Led the migration of the checkout to React, cutting load time by 38%.
Mentored four junior developers.
Globex
Software Engineer
June 2017 - February 2021 (3 years 9 months)
Barcelona, Spain
Built internal tooling used by 200 employees.
Education
Universidad Politécnica de Madrid
Bachelor's Degree, Computer Science · (2013 - 2017)
Page 1 of 2
`.trim().split('\n')

const GENERIC_ES = `
Lucía Fernández
Analista de datos
lucia@correo.es · +34 612 345 678 · Valencia
Perfil profesional
Analista con 5 años de experiencia en BI y modelado de datos.
Experiencia laboral
Analista de datos — Banco Sol  Enero 2020 – Actualidad
Automaticé informes mensuales con Python.
Becaria de análisis — Consultora Ágil  09/2018 – 12/2019
Apoyo al equipo en dashboards.
Formación
Grado en Estadística · Universitat de València 2014 - 2018
Habilidades
Python, SQL, Power BI; Excel
Idiomas
Español (Nativo)
Inglés (B2)
`.trim().split('\n')

describe('parseDate', () => {
  it('understands months in both languages and numeric forms', () => {
    expect(parseDate('March 2021')).toBe('2021-03')
    expect(parseDate('Marzo de 2020')).toBe('2020-03')
    expect(parseDate('sep. 2019')).toBe('2019-09')
    expect(parseDate('09/2018')).toBe('2018-09')
    expect(parseDate('2015')).toBe('2015-01')
    expect(parseDate('nonsense')).toBeNull()
  })
})

describe('parseResumeText — LinkedIn export (EN)', () => {
  const { data, isLinkedIn } = parseResumeText(LINKEDIN_EN)

  it('detects the LinkedIn layout', () => expect(isLinkedIn).toBe(true))

  it('reads identity and contact data', () => {
    expect(data.personalInfo.fullName).toBe('Daniel Ortega')
    expect(data.personalInfo.jobTitle).toBe('Senior Software Engineer')
    expect(data.personalInfo.email).toBe('daniel.ortega@example.com')
    expect(data.personalInfo.linkedin).toContain('linkedin.com/in/danielortega')
    expect(data.personalInfo.location).toContain('Madrid')
  })

  it('reads experiences with company before position, dates and description', () => {
    expect(data.experiences).toHaveLength(2)
    expect(data.experiences[0]).toMatchObject({ company: 'Acme Labs', position: 'Senior Software Engineer', startDate: '2021-03', endDate: '' })
    expect(data.experiences[0].description).toContain('checkout')
    expect(data.experiences[0].description).not.toContain('Madrid, Spain')
    expect(data.experiences[1]).toMatchObject({ company: 'Globex', position: 'Software Engineer', startDate: '2017-06', endDate: '2021-02' })
  })

  it('reads education, skills, languages and summary', () => {
    expect(data.education[0]).toMatchObject({ institution: 'Universidad Politécnica de Madrid', startDate: '2013-01', endDate: '2017-01' })
    expect(data.education[0].degree).toContain('Computer Science')
    expect(data.skills).toEqual(['React', 'TypeScript', 'Node.js'])
    expect(data.languages.map((l) => [l.name, l.level])).toEqual([['English', 'Nativo'], ['Spanish', 'C1']])
    expect(data.summary).toContain('accessible web products')
  })
})

describe('parseResumeText — conventional CV (ES)', () => {
  const { data, isLinkedIn } = parseResumeText(GENERIC_ES)

  it('is not mistaken for LinkedIn', () => expect(isLinkedIn).toBe(false))

  it('reads identity and contact data from the header', () => {
    expect(data.personalInfo.fullName).toBe('Lucía Fernández')
    expect(data.personalInfo.jobTitle).toBe('Analista de datos')
    expect(data.personalInfo.email).toBe('lucia@correo.es')
    expect(data.personalInfo.phone).toContain('612')
  })

  it('splits "Position — Company  dates" lines', () => {
    expect(data.experiences).toHaveLength(2)
    expect(data.experiences[0]).toMatchObject({ position: 'Analista de datos', company: 'Banco Sol', startDate: '2020-01', endDate: '' })
    expect(data.experiences[1]).toMatchObject({ position: 'Becaria de análisis', company: 'Consultora Ágil', startDate: '2018-09', endDate: '2019-12' })
  })

  it('reads skills and languages', () => {
    expect(data.skills).toEqual(['Python', 'SQL', 'Power BI', 'Excel'])
    expect(data.languages.map((l) => [l.name, l.level])).toEqual([['Español', 'Nativo'], ['Inglés', 'B2']])
  })
})

describe('parseResumeText — text as pdf.js really emits it', () => {
  // Two-column PDF: sidebar first, and the closing ")" of the last date range dropped by the font.
  const lines = ['Contact','daniel.ortega@example.com','www.linkedin.com/in/danielortega (LinkedIn)','Top Skills','React','TypeScript','Languages','English (Native or Bilingual)','Daniel Ortega','Senior Software Engineer','Madrid, Spain','Summary','Engineer focused on accessible web products.','Experience','Acme Labs','Senior Software Engineer','March 2021 - Present (3 years 8 months)','Madrid, Spain','Led the checkout migration to React.','Education','Universidad Politecnica de Madrid',"Bachelor's Degree, Computer Science · (2013 - 2017"]
  const { data } = parseResumeText(lines)

  it('keeps the sidebar lines out of the identity and the languages', () => {
    expect(data.personalInfo.fullName).toBe('Daniel Ortega')
    expect(data.languages).toHaveLength(1)
    expect(data.skills).toEqual(['React', 'TypeScript'])
  })

  it('tolerates a missing closing parenthesis on the date range', () => {
    expect(data.education[0]).toMatchObject({ institution: 'Universidad Politecnica de Madrid', startDate: '2013-01', endDate: '2017-01' })
  })
})

describe('parseResumeText — edge cases', () => {
  it('returns an empty but valid resume for empty input', () => {
    const { data, found } = parseResumeText([])
    expect(found).toEqual({ experiences: 0, education: 0, skills: 0 })
    expect(data.sectionOrder.length).toBeGreaterThan(0)
  })
})

describe('parseResumeText — ways of writing a date range', () => {
  const experienceWith = (range: string) =>
    parseResumeText(['Ana López', 'Experiencia', 'Desarrolladora — Acme', range, 'Hice cosas.']).data.experiences[0]

  it.each([
    ['Enero 2019 a Marzo 2021', '2019-01', '2021-03'],
    ['2019 al 2021', '2019-01', '2021-01'],
    ['Enero 2019 hasta la actualidad', '2019-01', ''],
    ['03-2019 - 05-2021', '2019-03', '2021-05'],
    ['Mar 2019 to Present', '2019-03', ''],
    ['2018 – 2020', '2018-01', '2020-01'],
  ])('reads "%s"', (range, startDate, endDate) => {
    expect(experienceWith(range)).toMatchObject({ position: 'Desarrolladora', company: 'Acme', startDate, endDate })
  })

  it('does not read a range out of a word that merely contains "a" or "to"', () => {
    expect(experienceWith('Marzo 2019 para 2021')).toBeUndefined()
  })
})
