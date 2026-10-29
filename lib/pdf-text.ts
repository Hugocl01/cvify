/**
 * Extracts the text of a PDF as lines, entirely in the browser (pdf.js is loaded on demand —
 * it's large and only needed for this one action). Nothing is uploaded.
 */

interface TextItem {
  str: string
  transform: number[]
  hasEOL?: boolean
}

const MAX_PAGES = 12
const MAX_BYTES = 8 * 1024 * 1024

export class PdfImportError extends Error {
  constructor(public code: 'tooLarge' | 'unreadable' | 'noText') {
    super(code)
  }
}

export async function extractPdfLines(file: File): Promise<string[]> {
  if (file.size > MAX_BYTES) throw new PdfImportError('tooLarge')

  const pdfjs = await import('pdfjs-dist')
  pdfjs.GlobalWorkerOptions.workerSrc = new URL('pdfjs-dist/build/pdf.worker.min.mjs', import.meta.url).toString()

  const task = pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) })
  let doc
  try {
    doc = await task.promise
  } catch {
    void task.destroy()
    throw new PdfImportError('unreadable')
  }

  const lines: string[] = []
  try {
    for (let pageNumber = 1; pageNumber <= Math.min(doc.numPages, MAX_PAGES); pageNumber++) {
      const page = await doc.getPage(pageNumber)
      const content = await page.getTextContent()

      // Items arrive in content-stream order. Start a new line when the baseline moves or the
      // item says it ends a line; keep order otherwise (LinkedIn emits its sidebar first).
      let current = ''
      let lastY: number | null = null
      for (const item of content.items as TextItem[]) {
        if (typeof item.str !== 'string') continue
        const y = item.transform?.[5] ?? 0
        if (lastY !== null && Math.abs(y - lastY) > 2 && current.trim()) {
          lines.push(current)
          current = ''
        }
        current += item.str
        lastY = y
        if (item.hasEOL && current.trim()) {
          lines.push(current)
          current = ''
        }
      }
      if (current.trim()) lines.push(current)
    }
  } finally {
    void task.destroy()
  }

  const cleaned = lines.map((l) => l.replace(/\s+/g, ' ').trim()).filter(Boolean)
  // A scanned PDF has no text layer; there's nothing to parse (OCR is out of scope).
  if (cleaned.join('').length < 40) throw new PdfImportError('noText')
  return cleaned
}
