import { describe, expect, it } from 'vitest'
import { zipSync, strToU8 } from 'fflate'
import { DocxImportError, docxXmlToLines, extractDocxLines } from './import-docx'
import { resumeToDocxBlob } from './resume-docx-export'
import { parseResumeText } from './import-pdf'
import { defaultResumeSettings } from './document-normalize'
import { generateSampleResume } from './sample-resume'

const p = (...runs: string[]) => `<w:p>${runs.map((r) => `<w:r><w:t xml:space="preserve">${r}</w:t></w:r>`).join('')}</w:p>`
const docxWith = (body: string) => zipSync({ 'word/document.xml': strToU8(`<w:document><w:body>${body}</w:body></w:document>`) })

describe('docxXmlToLines', () => {
  it('makes one line per paragraph, joins runs, decodes entities and honours breaks', () => {
    const xml = `${p('Hola ', 'mundo')}${p('R&amp;D &#233;xito')}<w:p><w:r><w:t>uno</w:t><w:br/><w:t>dos</w:t></w:r></w:p>`
    expect(docxXmlToLines(xml)).toEqual(['Hola mundo', 'R&D éxito', 'uno', 'dos'])
  })

  it('reads text inside table cells', () => {
    expect(docxXmlToLines(`<w:tbl><w:tr><w:tc>${p('Experiencia')}</w:tc><w:tc>${p('Acme')}</w:tc></w:tr></w:tbl>`)).toEqual(['Experiencia', 'Acme'])
  })
})

describe('extractDocxLines', () => {
  it('reads a docx container', () => {
    const lines = extractDocxLines(docxWith(p('Ana García López') + p('Ingeniera de software y analista de datos con experiencia')))
    expect(lines[0]).toBe('Ana García López')
  })

  it('rejects things that are not a docx, or have no text', () => {
    expect(() => extractDocxLines(new Uint8Array([1, 2, 3]))).toThrow(DocxImportError)
    expect(() => extractDocxLines(zipSync({ 'other.txt': strToU8('x') }))).toThrow(DocxImportError)
    expect(() => extractDocxLines(docxWith(p('corto')))).toThrowError(/noText/)
  })
})

describe('round trip with CVify’s own Word export', () => {
  it('re-imports what it exported', async () => {
    const sample = generateSampleResume('es')
    const blob = await resumeToDocxBlob(sample, defaultResumeSettings)
    const lines = extractDocxLines(new Uint8Array(await blob.arrayBuffer()))
    const { data } = parseResumeText(lines)

    expect(data.personalInfo.fullName).toBe(sample.personalInfo.fullName)
    expect(data.personalInfo.email).toBe(sample.personalInfo.email)
    expect(data.experiences).toHaveLength(sample.experiences.length)
    expect(data.experiences[0].position).toBe(sample.experiences[0].position)
    expect(data.experiences[0].company).toBe(sample.experiences[0].company)
    expect(data.experiences[0].startDate).toBe(sample.experiences[0].startDate)
    expect(data.education).toHaveLength(sample.education.length)
    expect(data.skills.length).toBeGreaterThan(0)
  })
})
