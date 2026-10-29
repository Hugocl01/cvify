import { describe, expect, it } from 'vitest'
import { resumeCompleteness } from './completeness'
import { defaultResumeData } from './document-normalize'
import { generateSampleResume } from './sample-resume'

describe('resumeCompleteness', () => {
  it('weights add up to 100 and an empty CV scores 0', () => {
    const { percent, items } = resumeCompleteness(defaultResumeData)
    expect(percent).toBe(0)
    expect(items.reduce((s, i) => s + i.weight, 0)).toBe(100)
  })

  it('scores the sample CV highly and lists what is missing', () => {
    const sample = generateSampleResume('es')
    const { percent, items } = resumeCompleteness(sample)
    expect(percent).toBeGreaterThanOrEqual(80)
    expect(items.filter((i) => !i.done).every((i) => i.weight < 22)).toBe(true)
  })

  it('counts a section only once it has real content', () => {
    const base = { ...defaultResumeData, experiences: [{ id: '1', company: 'Acme', position: '', startDate: '', endDate: '', description: '' }] }
    expect(resumeCompleteness(base).items.find((i) => i.id === 'experience')?.done).toBe(false)
    const filled = { ...base, experiences: [{ ...base.experiences[0], position: 'Dev', startDate: '2020-01' }] }
    expect(resumeCompleteness(filled).items.find((i) => i.id === 'experience')?.done).toBe(true)
  })

  it('needs at least five skills and a real summary', () => {
    expect(resumeCompleteness({ ...defaultResumeData, skills: ['a', 'b', 'c', 'd'] }).items.find((i) => i.id === 'skills')?.done).toBe(false)
    expect(resumeCompleteness({ ...defaultResumeData, skills: ['a', 'b', 'c', 'd', 'e'] }).items.find((i) => i.id === 'skills')?.done).toBe(true)
    expect(resumeCompleteness({ ...defaultResumeData, summary: 'corto' }).items.find((i) => i.id === 'summary')?.done).toBe(false)
  })
})
