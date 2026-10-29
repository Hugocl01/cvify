import { describe, expect, it } from 'vitest'
import { unzipSync, strFromU8 } from 'fflate'
import { resumeToDocxBlob } from './resume-docx-export'
import { coverLetterToDocxBlob } from './cover-letter-docx-export'
import { defaultCoverLetterData, defaultResumeSettings } from './document-normalize'
import { generateSampleResume } from './sample-resume'

const xmlOf = async (blob: Blob) => strFromU8(unzipSync(new Uint8Array(await blob.arrayBuffer()))['word/document.xml'])
const sample = generateSampleResume('es')

describe('Word export follows the layout settings', () => {
  it('puts a page break before the sections the user chose', async () => {
    const xml = await xmlOf(await resumeToDocxBlob(sample, { ...defaultResumeSettings, pageBreaks: ['education'] }))
    expect((xml.match(/w:pageBreakBefore/g) ?? []).length).toBe(1)
    const none = await xmlOf(await resumeToDocxBlob(sample, defaultResumeSettings))
    expect(none).not.toContain('w:pageBreakBefore')
  })

  it('scales paragraph spacing with the density setting', async () => {
    const spacing = async (value: number) => {
      const xml = await xmlOf(await resumeToDocxBlob(sample, { ...defaultResumeSettings, spacing: value }))
      return Number(/w:before="(\d+)"/.exec(xml)?.[1])
    }
    expect(await spacing(100)).toBe(280)
    expect(await spacing(60)).toBe(168)
  })

  it('applies font size, accent colour and a Word-safe font', async () => {
    const xml = await xmlOf(await resumeToDocxBlob(sample, { ...defaultResumeSettings, fontScale: 120, primaryColor: '#059669', fontFamily: 'serif' }))
    expect(xml).toContain('w:ascii="Georgia"')
    expect(xml).toContain('w:color w:val="059669"')
    expect(xml).toContain('w:sz w:val="26"') // 11pt * 1.2 -> 13.2pt -> 26 half-points
  })

  it('applies line spacing and font to cover letters too', async () => {
    const xml = await xmlOf(await coverLetterToDocxBlob({ ...defaultCoverLetterData, greeting: 'Hola' }, { ...defaultResumeSettings, lineHeight: 1.5, fontFamily: 'mono' }))
    expect(xml).toContain('w:line="360"')
    expect(xml).toContain('Courier New')
  })

  it('puts the custom sections where the order says, not always last', async () => {
    const data = {
      ...sample,
      customSections: [{ id: 'c1', title: 'Voluntariado', items: [{ id: 'i1', title: 'Mentor', subtitle: 'Code.org', date: '', description: '' }] }],
    }
    const positionOf = async (order: typeof data.sectionOrder) => {
      const xml = await xmlOf(await resumeToDocxBlob({ ...data, sectionOrder: order }, defaultResumeSettings))
      return { custom: xml.indexOf('Voluntariado'), education: xml.indexOf('Educación') }
    }
    const first = await positionOf(['custom', 'experience', 'education'])
    expect(first.custom).toBeLessThan(first.education)
    const last = await positionOf(['experience', 'education', 'custom'])
    expect(last.custom).toBeGreaterThan(last.education)
  })
})
