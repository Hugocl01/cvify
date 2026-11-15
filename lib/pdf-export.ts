import type { jsPDF } from 'jspdf'
import { PAGE_HEIGHT_PX, PAGE_WIDTH_PX } from '@/components/resume/templates/shared'
import { collectPageContent, needsUnicodeFont, toPdfText, type PageContent, type TextRun } from '@/lib/pdf-text-layer'

// The off-screen pages are laid out at PAGE_WIDTH_PX × PAGE_HEIGHT_PX CSS pixels; the PDF page is A4.
const PAGE_WIDTH_MM = 210
const PAGE_HEIGHT_MM = 297
const MM_PER_PX = PAGE_WIDTH_MM / PAGE_WIDTH_PX
const PT_PER_MM = 72 / 25.4

export type PdfMode = 'vector' | 'image' | 'print'

type FontStyle = 'normal' | 'bold' | 'italic' | 'bolditalic'
const styleOf = (run: Pick<TextRun, 'bold' | 'italic'>): FontStyle => (run.bold && run.italic ? 'bolditalic' : run.bold ? 'bold' : run.italic ? 'italic' : 'normal')

const UNICODE_FONT = 'LiberationSans'
const UNICODE_FILES: Record<FontStyle, string> = {
  normal: 'LiberationSans-Regular.ttf',
  bold: 'LiberationSans-Bold.ttf',
  italic: 'LiberationSans-Italic.ttf',
  bolditalic: 'LiberationSans-BoldItalic.ttf',
}
const BUILT_IN = { sans: 'helvetica', serif: 'times', mono: 'courier' } as const

async function toBase64(response: Response): Promise<string> {
  const bytes = new Uint8Array(await response.arrayBuffer())
  let binary = ''
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  return btoa(binary)
}

/**
 * Registers the bundled Unicode font (only the styles the document uses) so Polish, Greek or Cyrillic text survives
 * instead of losing letters. False if it can't be fetched (offline and never cached): the built-in fonts are used.
 */
async function loadUnicodeFont(pdf: jsPDF, styles: Set<FontStyle>): Promise<boolean> {
  try {
    for (const style of styles) {
      const response = await fetch(`/fonts/${UNICODE_FILES[style]}`)
      if (!response.ok) return false
      pdf.addFileToVFS(UNICODE_FILES[style], await toBase64(response))
      pdf.addFont(UNICODE_FILES[style], UNICODE_FONT, style)
    }
    return true
  } catch {
    return false
  }
}

function drawLinks(pdf: jsPDF, content: PageContent) {
  for (const link of content.links) {
    pdf.link(link.x * MM_PER_PX, link.y * MM_PER_PX, link.width * MM_PER_PX, link.height * MM_PER_PX, { url: link.url })
  }
}

/**
 * Writes a run at its measured position, squeezed or stretched to the width it has on screen. It is scaled as a
 * whole (a PDF "horizontal scaling"), never by opening gaps between letters: a gap is what a text extractor reads as a
 * space, so "Valentina" would come out as "V a l e n t i n a".
 */
function drawRun(pdf: jsPDF, run: TextRun, text: string, options: { font: string; style: FontStyle; invisible: boolean }) {
  pdf.setFont(options.font, options.style)
  pdf.setFontSize(run.fontSize * MM_PER_PX * PT_PER_MM)
  const natural = pdf.getTextWidth(text)
  const target = run.width * MM_PER_PX
  const horizontalScale = natural > 0 ? Math.min(1.6, Math.max(0.6, target / natural)) : 1
  const x = run.x * MM_PER_PX
  const baseline = (run.y + run.height * 0.8) * MM_PER_PX
  if (!options.invisible) pdf.setTextColor(run.color[0], run.color[1], run.color[2])
  pdf.text(text, x, baseline, { baseline: 'alphabetic', renderingMode: options.invisible ? 'invisible' : 'fill', horizontalScale })
  if (run.underline && !options.invisible) {
    const thickness = run.fontSize * MM_PER_PX * 0.06
    pdf.setFillColor(run.color[0], run.color[1], run.color[2])
    pdf.rect(x, baseline + run.fontSize * MM_PER_PX * 0.12, target, thickness, 'F')
  }
}

/** The page drawn as a real PDF: flat blocks and rules, then the text, all vectors. */
function drawVectorPage(pdf: jsPDF, content: PageContent, unicode: boolean) {
  for (const shape of content.shapes) {
    pdf.setFillColor(shape.color[0], shape.color[1], shape.color[2])
    pdf.rect(shape.x * MM_PER_PX, shape.y * MM_PER_PX, shape.width * MM_PER_PX, shape.height * MM_PER_PX, 'F')
  }
  for (const run of content.runs) {
    const text = toPdfText(run.text, unicode)
    if (text) drawRun(pdf, run, text, { font: unicode ? UNICODE_FONT : BUILT_IN[run.font], style: styleOf(run), invisible: false })
  }
  drawLinks(pdf, content)
}

/**
 * Renders the off-screen A4 pages (`.resume-page-export`, see components/document/document-preview.tsx) to a
 * multi-page PDF and downloads it.
 *
 *   * A simple page (white, plain text, rules and flat colour — see lib/pdf-text-layer.ts) becomes a real vector PDF:
 *     a few KB, sharp at any zoom, every word selectable, with the text exactly where the preview has it.
 *   * Anything else (photos, rounded cards, shadows, gradients…) is captured as an image so it looks exactly like the
 *     preview, with its words laid over it as invisible text so it can still be selected and read by an ATS.
 *   * If anything fails, the browser's print dialog.
 *
 * Loaded on demand: only needed for this one action. Resolves with the way it went.
 */
export async function downloadPagesAsPdf(fileBaseName: string): Promise<PdfMode> {
  const pageElements = Array.from(document.querySelectorAll<HTMLElement>('.resume-page-export'))
  if (pageElements.length === 0) {
    window.print()
    return 'print'
  }

  try {
    const { jsPDF } = await import('jspdf')
    const pdf = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait', compress: true })
    pdf.setProperties({ title: fileBaseName, creator: 'CVify' })

    let contents: PageContent[] = []
    try {
      contents = pageElements.map((page) => collectPageContent(page, PAGE_HEIGHT_PX))
    } catch (error) {
      console.error('Error reading the page text for the PDF:', error)
    }

    const vector = contents.length === pageElements.length && contents.every((c) => c.unsupported.length === 0 && c.runs.length > 0)
    const everyRun = contents.flatMap((content) => content.runs)
    const unicode = everyRun.some((run) => needsUnicodeFont(run.text)) && (await loadUnicodeFont(pdf, vector ? new Set(everyRun.map(styleOf)) : new Set<FontStyle>(['normal'])))

    if (vector) {
      contents.forEach((content, i) => {
        if (i > 0) pdf.addPage()
        drawVectorPage(pdf, content, unicode)
      })
      pdf.save(`${fileBaseName}.pdf`)
      return 'vector'
    }

    // Why this one isn't a vector PDF (shows in the console when its level is set to verbose).
    console.debug('PDF drawn as an image: unsupported by vector export:', [...new Set(contents.flatMap((c) => c.unsupported))])

    // html-to-image renders via the browser itself (SVG foreignObject), so modern CSS colours that
    // Tailwind v4 emits (oklch / lab / color-mix) come out right — unlike html2canvas, whose colour
    // parser drops them and left text invisible in the PDF.
    const { toPng } = await import('html-to-image')
    for (let i = 0; i < pageElements.length; i++) {
      const dataUrl = await toPng(pageElements[i], {
        pixelRatio: 2,
        backgroundColor: '#ffffff',
        width: pageElements[i].offsetWidth,
        height: pageElements[i].offsetHeight,
      })
      if (i > 0) pdf.addPage()
      pdf.addImage(dataUrl, 'PNG', 0, 0, PAGE_WIDTH_MM, PAGE_HEIGHT_MM, undefined, 'FAST')
      const content = contents[i]
      if (content) {
        try {
          for (const run of content.runs) {
            const text = toPdfText(run.text, unicode)
            if (text) drawRun(pdf, run, text, { font: unicode ? UNICODE_FONT : BUILT_IN[run.font], style: unicode ? 'normal' : styleOf(run), invisible: true })
          }
          drawLinks(pdf, content)
        } catch (error) {
          console.error('Error adding the text layer to the PDF:', error)
        }
      }
    }
    pdf.save(`${fileBaseName}.pdf`)
    return 'image'
  } catch (error) {
    console.error('Error generating PDF:', error)
    window.print()
    return 'print'
  }
}
