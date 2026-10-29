import type * as Docx from 'docx'
import { heading, formatDate, fieldFallback } from '@/components/resume/templates/shared'
import { docxStyleFrom, halfPoints, twips, type DocxStyle } from '@/lib/docx-style'
import type { ResumeData, ResumeSettings, ContentLanguage, SectionOrderItem, SectionType } from '@/types/resume'

interface Ctx {
  docx: typeof Docx
  style: DocxStyle
  language: ContentLanguage
  /** Sections that start on a new page. */
  breaks: ReadonlySet<SectionType>
}

function dateRange(start: string, end: string, language: ContentLanguage): string {
  const from = formatDate(start, language)
  const to = end ? formatDate(end, language) : fieldFallback(language, 'present')
  return [from, to].filter(Boolean).join(' – ')
}

function heading2(c: Ctx, text: string, pageBreakBefore = false): Docx.Paragraph {
  return new c.docx.Paragraph({
    heading: c.docx.HeadingLevel.HEADING_2,
    pageBreakBefore,
    spacing: { before: twips(c.style, 280), after: twips(c.style, 120), line: c.style.line },
    children: [new c.docx.TextRun({ text, bold: true, color: c.style.color, font: c.style.font, size: halfPoints(c.style, 13) })],
  })
}

function bodyPara(c: Ctx, text: string, opts: { bold?: boolean; italics?: boolean } = {}): Docx.Paragraph {
  return new c.docx.Paragraph({
    children: [new c.docx.TextRun({ text, bold: opts.bold, italics: opts.italics, font: c.style.font, size: halfPoints(c.style, 11) })],
    spacing: { after: twips(c.style, 80), line: c.style.line },
  })
}

function bullet(c: Ctx, text: string): Docx.Paragraph {
  return new c.docx.Paragraph({
    children: [new c.docx.TextRun({ text: `• ${text}`, font: c.style.font, size: halfPoints(c.style, 11) })],
    spacing: { after: twips(c.style, 60), line: c.style.line },
    indent: { left: 220 },
  })
}

function customParagraphs(c: Ctx, data: ResumeData): Docx.Paragraph[] {
  return data.customSections.flatMap((section) => [
    heading2(c, section.title),
    ...section.items.flatMap((item) => [
      bodyPara(c, [item.title, item.subtitle].filter(Boolean).join(' — '), { bold: true }),
      ...(formatDate(item.date, c.language) ? [bodyPara(c, formatDate(item.date, c.language), { italics: true })] : []),
      ...(item.description ? [bodyPara(c, item.description)] : []),
    ]),
  ])
}

function sectionParagraphs(c: Ctx, section: SectionOrderItem, data: ResumeData): Docx.Paragraph[] {
  const lang = c.language
  if (section === 'custom') return customParagraphs(c, data)
  const h = (text: string) => heading2(c, text, c.breaks.has(section))
  switch (section) {
    case 'experience':
      if (data.experiences.length === 0) return []
      return [
        h(heading(lang, 'experience')),
        ...data.experiences.flatMap((exp) => [
          bodyPara(c, [exp.position, exp.company].filter(Boolean).join(' — '), { bold: true }),
          bodyPara(c, dateRange(exp.startDate, exp.endDate, lang), { italics: true }),
          ...(exp.description ? [bodyPara(c, exp.description)] : []),
        ]),
      ]
    case 'education':
      if (data.education.length === 0) return []
      return [
        h(heading(lang, 'education')),
        ...data.education.flatMap((edu) => [
          bodyPara(c, [edu.degree, edu.institution].filter(Boolean).join(' — '), { bold: true }),
          bodyPara(c, dateRange(edu.startDate, edu.endDate, lang), { italics: true }),
          ...(edu.description ? [bodyPara(c, edu.description)] : []),
        ]),
      ]
    case 'skills':
      if (data.skills.length === 0) return []
      return [h(heading(lang, 'skills')), bodyPara(c, data.skills.join(', '))]
    case 'languages':
      if (data.languages.length === 0) return []
      return [h(heading(lang, 'languages')), bodyPara(c, data.languages.map((l) => `${l.name} (${l.level})`).join(', '))]
    case 'certifications':
      if (data.certifications.length === 0) return []
      return [
        h(heading(lang, 'certifications')),
        ...data.certifications.flatMap((cert) => [
          bullet(c, [cert.name, cert.issuer].filter(Boolean).join(' — ')),
          ...(formatDate(cert.date, lang) || cert.url
            ? [bodyPara(c, [formatDate(cert.date, lang), cert.url].filter(Boolean).join(' · '), { italics: true })]
            : []),
        ]),
      ]
    case 'projects':
      if (data.projects.length === 0) return []
      return [
        h(heading(lang, 'projects')),
        ...data.projects.flatMap((project) => [
          bodyPara(c, project.name, { bold: true }),
          ...(project.description ? [bodyPara(c, project.description)] : []),
          ...(project.technologies.length > 0 ? [bodyPara(c, project.technologies.join(', '), { italics: true })] : []),
          ...(project.url ? [bodyPara(c, project.url, { italics: true })] : []),
        ]),
      ]
    default:
      return []
  }
}

/**
 * Builds a Word document from a resume — a single generic layout, not one per visual template
 * (replicating 24 arbitrary CSS layouts as a .docx would be its own multi-week project). It does
 * follow the settings that translate: font size, line spacing, spacing density, accent colour,
 * a similar font, and the sections the user asked to start on a new page. `docx` is loaded on
 * demand — only needed for this one action.
 */
export async function resumeToDocxBlob(data: ResumeData, settings: ResumeSettings): Promise<Blob> {
  const docx = await import('docx')
  const style = docxStyleFrom(settings)
  const language = settings.contentLanguage
  const c: Ctx = { docx, style, language, breaks: new Set(settings.pageBreaks ?? []) }

  const { personalInfo } = data
  const contactLine = [personalInfo.email, personalInfo.phone, personalInfo.location, personalInfo.website, personalInfo.linkedin].filter(Boolean).join(' · ')
  const centered = (text: string, points: number, bold: boolean, after: number) =>
    new docx.Paragraph({
      alignment: docx.AlignmentType.CENTER,
      children: [new docx.TextRun({ text, bold, font: style.font, size: halfPoints(style, points) })],
      spacing: { after: twips(style, after), line: style.line },
    })

  const children: Docx.Paragraph[] = [
    centered(personalInfo.fullName || fieldFallback(language, 'fullName'), 16, true, 80),
    ...(personalInfo.jobTitle ? [centered(personalInfo.jobTitle, 12, false, 80)] : []),
    ...(contactLine ? [centered(contactLine, 10, false, 200)] : []),
    ...(data.summary ? [heading2(c, language === 'es' ? 'Perfil' : 'Profile'), bodyPara(c, data.summary)] : []),
    ...data.sectionOrder.flatMap((section) => sectionParagraphs(c, section, data)),
  ]

  return docx.Packer.toBlob(new docx.Document({ sections: [{ children }] }))
}
