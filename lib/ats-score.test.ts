import { describe, expect, it } from 'vitest'
import { analyzeAts } from './ats-score'
import { defaultResumeData, defaultResumeSettings } from './document-normalize'
import { generateSampleResume } from './sample-resume'

const sample = generateSampleResume('es')

describe('analyzeAts', () => {
  it('scores a complete CV on an ATS template at the top of the range', () => {
    const report = analyzeAts({ ...sample, personalInfo: { ...sample.personalInfo, photo: null }, customSections: [] }, { ...defaultResumeSettings, template: 'ats-basic' })
    expect(report.score).toBeGreaterThanOrEqual(90)
  })

  it('weights add up to 100', () => {
    const report = analyzeAts(sample, defaultResumeSettings)
    expect(report.factors.reduce((sum, f) => sum + f.max, 0)).toBe(100)
  })

  it('penalises multi-column templates', () => {
    const base = analyzeAts(sample, { ...defaultResumeSettings, template: 'linkedin' })
    const risky = analyzeAts(sample, { ...defaultResumeSettings, template: 'modern' })
    expect(risky.score).toBeLessThan(base.score)
    expect(risky.factors.find((f) => f.id === 'layout')?.status).toBe('fail')
  })

  it('flags a photo', () => {
    const withPhoto = analyzeAts({ ...sample, personalInfo: { ...sample.personalInfo, photo: 'data:image/png;base64,x' } }, defaultResumeSettings)
    expect(withPhoto.factors.find((f) => f.id === 'photo')?.status).toBe('warn')
  })

  it('scores an empty CV low', () => {
    expect(analyzeAts(defaultResumeData, defaultResumeSettings).score).toBeLessThan(60)
  })
})
