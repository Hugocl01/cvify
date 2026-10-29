import { unzipSync } from 'fflate'

/**
 * Reads the text of a Word (.docx) file as lines, in the browser. A .docx is a zip whose body is
 * word/document.xml; each `<w:p>` is a paragraph, so each becomes one line (table cells included,
 * which is how most CV templates lay out their columns). Nothing is uploaded.
 */

export class DocxImportError extends Error {
  constructor(public code: 'tooLarge' | 'unreadable' | 'noText') {
    super(code)
  }
}

const MAX_BYTES = 8 * 1024 * 1024
/** Guards against a zip bomb: the body XML of a real CV is a small fraction of this. */
const MAX_XML_BYTES = 30 * 1024 * 1024

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" }

const decode = (text: string) =>
  text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, entity: string) => {
    if (entity[0] === '#') {
      const code = entity[1].toLowerCase() === 'x' ? parseInt(entity.slice(2), 16) : parseInt(entity.slice(1), 10)
      return Number.isFinite(code) && code > 0 && code < 0x110000 ? String.fromCodePoint(code) : match
    }
    return ENTITIES[entity.toLowerCase()] ?? match
  })

/** Turns the body XML into one string per paragraph (a soft line break inside a paragraph becomes its own line). */
export function docxXmlToLines(xml: string): string[] {
  const lines: string[] = []
  for (const paragraph of xml.split(/<\/w:p>/)) {
    let current = ''
    // Walk the runs in order: text, tabs and line breaks.
    for (const match of paragraph.matchAll(/<w:t(?:\s[^>]*)?>([\s\S]*?)<\/w:t>|<w:tab\s*\/>|<w:br\s*\/>|<w:br\s[^>]*\/>/g)) {
      if (match[0].startsWith('<w:t')) current += decode(match[1])
      else if (match[0].startsWith('<w:tab')) current += '  '
      else {
        if (current.trim()) lines.push(current)
        current = ''
      }
    }
    if (current.trim()) lines.push(current)
  }
  return lines.map((line) => line.replace(/\s+/g, ' ').trim()).filter(Boolean)
}

export function extractDocxLines(bytes: Uint8Array): string[] {
  if (bytes.byteLength > MAX_BYTES) throw new DocxImportError('tooLarge')

  let xml: string
  try {
    const files = unzipSync(bytes, { filter: (file) => file.name === 'word/document.xml' && file.originalSize <= MAX_XML_BYTES })
    const body = files['word/document.xml']
    if (!body) throw new DocxImportError('unreadable')
    xml = new TextDecoder('utf-8').decode(body)
  } catch (e) {
    throw e instanceof DocxImportError ? e : new DocxImportError('unreadable')
  }

  const lines = docxXmlToLines(xml)
  if (lines.join('').length < 40) throw new DocxImportError('noText')
  return lines
}
