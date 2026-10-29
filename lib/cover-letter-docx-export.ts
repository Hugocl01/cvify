import type * as Docx from 'docx'
import { formatDate } from '@/components/resume/templates/shared'
import { docxStyleFrom, halfPoints, twips } from '@/lib/docx-style'
import type { CoverLetterData, CoverLetterSettings } from '@/types/cover-letter'

/**
 * Builds a Word document from a cover letter — see resume-docx-export.ts for why this is one generic
 * layout rather than 24. Font size, line spacing, spacing density and a similar font carry over.
 * `docx` is loaded on demand.
 */
export async function coverLetterToDocxBlob(data: CoverLetterData, settings: CoverLetterSettings): Promise<Blob> {
  const docx = await import('docx')
  const style = docxStyleFrom(settings)
  const language = settings.contentLanguage

  const para = (text: string, opts: { bold?: boolean; alignment?: (typeof Docx.AlignmentType)[keyof typeof Docx.AlignmentType] } = {}) =>
    new docx.Paragraph({
      alignment: opts.alignment,
      children: [new docx.TextRun({ text, bold: opts.bold, font: style.font, size: halfPoints(style, 11) })],
      spacing: { after: twips(style, 200), line: style.line },
    })

  const { personalInfo, recipient } = data
  const contactLine = [personalInfo.email, personalInfo.phone, personalInfo.location, personalInfo.website, personalInfo.linkedin].filter(Boolean).join(' · ')
  const recipientLines = [recipient.hiringManagerName, recipient.companyName, recipient.address].filter(Boolean)

  const children: Docx.Paragraph[] = [
    para(personalInfo.fullName, { bold: true }),
    ...(personalInfo.jobTitle ? [para(personalInfo.jobTitle)] : []),
    ...(contactLine ? [para(contactLine)] : []),
    ...(formatDate(data.date, language) ? [para(formatDate(data.date, language), { alignment: docx.AlignmentType.RIGHT })] : []),
    ...recipientLines.map((line) => para(line)),
    ...(data.subject ? [para(data.subject, { bold: true })] : []),
    ...(data.greeting ? [para(data.greeting)] : []),
    ...data.bodyParagraphs.filter((p) => p.text.trim()).map((p) => para(p.text)),
    ...(data.closing ? [para(data.closing)] : []),
    ...(data.signatureName ? [para(data.signatureName, { bold: true })] : []),
  ]

  return docx.Packer.toBlob(new docx.Document({ sections: [{ children }] }))
}
