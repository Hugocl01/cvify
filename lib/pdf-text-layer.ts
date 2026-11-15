/**
 * Reading a rendered page — its words, where they are, how they look — so the PDF export can write them as text.
 *
 * Two uses:
 *   * Simple pages (white page, plain text, rules and flat colour blocks: the ATS templates and most single-column
 *     ones) are drawn as a real vector PDF: small, sharp, selectable.
 *   * Everything else is still a screenshot, but carries the same words as invisible text on top, so it can be
 *     selected, searched and read by an applicant-tracking system.
 *
 * Positions come from the browser's own layout (Range rectangles), so the PDF matches the preview line for line.
 */

export type FontKind = 'sans' | 'serif' | 'mono'

export interface TextRun {
  /** One visual line of consecutive words, in the document's own order, as it is drawn (after `text-transform`). */
  text: string
  /** Position and size in CSS pixels, relative to the page's top-left corner. */
  x: number
  y: number
  width: number
  height: number
  /** Computed font size in CSS pixels. */
  fontSize: number
  color: RGB
  bold: boolean
  italic: boolean
  underline: boolean
  font: FontKind
}

export interface LinkBox {
  url: string
  x: number
  y: number
  width: number
  height: number
}

/** A filled rectangle: a background, or one side of a border. */
export interface Shape {
  x: number
  y: number
  width: number
  height: number
  color: RGB
}

export interface PageContent {
  runs: TextRun[]
  links: LinkBox[]
  shapes: Shape[]
  /** Why this page can't be drawn as vectors (empty when it can). */
  unsupported: string[]
}

export type RGB = [number, number, number]

// ---- text ----

/** What the PDF's built-in Helvetica / Times / Courier can draw: printable Latin-1 plus the WinAnsi punctuation CVs use. */
const WIN_ANSI = /[ -~ -ÿ–—‘’“”•…€]/
/** What the bundled Liberation Sans covers well: Latin extended, Greek, Cyrillic and common punctuation and currency. */
const LIBERATION = /[ -~ -ɏͰ-ϿЀ-ӿḀ-ỿ‐-‧‰-⁞₠-₿™←-↓]/

// Letters that look like a base letter but have no accent to strip.
const LOOKALIKES: Record<string, string> = { Ł: 'L', ł: 'l', Đ: 'D', đ: 'd', ı: 'i', Ħ: 'H', ħ: 'h' }

/** Whether `text` needs more than the PDF's built-in fonts can draw. */
export function needsUnicodeFont(text: string): boolean {
  for (const char of text) if (!WIN_ANSI.test(char) && !/[\s​-‍⁠﻿­]/.test(char) && LIBERATION.test(char)) return true
  return false
}

/**
 * Text the chosen font can encode. With the bundled Unicode font (`unicode`), anything it covers is kept; with the
 * built-in ones, letters outside Latin-1 lose their accent when they have one ("ń" → "n", "ł" → "l") and other
 * characters are dropped rather than written as garbage.
 */
export function toPdfText(text: string, unicode = false): string {
  const supported = unicode ? LIBERATION : WIN_ANSI
  let result = ''
  for (const char of text.replace(/[​-‍⁠﻿]/g, '').replace(/­/g, '')) {
    if (/\s/.test(char)) {
      result += ' '
    } else if (supported.test(char)) {
      result += char
    } else {
      result += (LOOKALIKES[char] ?? char).normalize('NFD').replace(/[̀-ͯ]/g, '').split('').filter((c) => supported.test(c)).join('')
    }
  }
  return result.replace(/ {2,}/g, ' ').trim()
}

/** Which of the PDF's three built-in families looks closest to a CSS `font-family` list. */
export function fontKindOf(fontFamily: string): FontKind {
  const first = fontFamily.split(',')[0].toLowerCase()
  if (/mono|courier|consolas|menlo/.test(first)) return 'mono'
  if (/lora|georgia|playfair|times|serif/.test(first) && !/sans/.test(first)) return 'serif'
  return 'sans'
}

export function applyTextTransform(text: string, transform: string): string {
  if (transform === 'uppercase') return text.toUpperCase()
  if (transform === 'lowercase') return text.toLowerCase()
  if (transform === 'capitalize') return text.replace(/(^|\s)(\S)/g, (_, space: string, letter: string) => space + letter.toUpperCase())
  return text
}

// ---- colour ----

const colorCache = new Map<string, RGB & { alpha?: number }>()
let colorContext: CanvasRenderingContext2D | null | undefined

/**
 * Any CSS colour the browser computes (Tailwind v4 yields `lab()`, `oklch()`, `color-mix()` results) as sRGB, plus
 * its opacity, by painting one pixel and reading it back.
 */
export function parseColor(css: string): { rgb: RGB; alpha: number } {
  let cached = colorCache.get(css)
  if (!cached) {
    if (colorContext === undefined) colorContext = document.createElement('canvas').getContext('2d', { willReadFrequently: true })
    const context = colorContext
    if (!context) {
      cached = Object.assign([0, 0, 0] as RGB, { alpha: 1 })
    } else {
      context.clearRect(0, 0, 1, 1)
      context.fillStyle = '#000'
      context.fillStyle = css
      context.fillRect(0, 0, 1, 1)
      const [r, g, b, a] = context.getImageData(0, 0, 1, 1).data
      // Un-premultiply: the canvas stores partly transparent pixels scaled by their alpha.
      cached = Object.assign((a === 0 ? [0, 0, 0] : [Math.round((r * 255) / a), Math.round((g * 255) / a), Math.round((b * 255) / a)]) as RGB, { alpha: a / 255 })
    }
    colorCache.set(css, cached)
  }
  return { rgb: [cached[0], cached[1], cached[2]], alpha: cached.alpha ?? 1 }
}

// ---- reading the page ----

const LINK_PROTOCOLS = new Set(['http:', 'https:', 'mailto:', 'tel:'])

interface Piece {
  text: string
  rect: DOMRect
  /** True for a whole word or the first character of a split one: a space goes before it within a line. */
  startsWord: boolean
}

/** A word's text with the box it occupies; a word that wraps across lines is split character by character. */
function wordPieces(node: Text, start: number, end: number): Piece[] {
  const range = document.createRange()
  range.setStart(node, start)
  range.setEnd(node, end)
  const rects = Array.from(range.getClientRects()).filter((r) => r.width > 0 && r.height > 0)
  if (rects.length === 0) return []
  if (rects.length === 1) return [{ text: node.data.slice(start, end), rect: rects[0], startsWord: true }]

  const pieces: Piece[] = []
  for (let i = start; i < end; i++) {
    range.setStart(node, i)
    range.setEnd(node, i + 1)
    const rect = range.getClientRects()[0]
    if (rect && rect.width > 0) pieces.push({ text: node.data[i], rect, startsWord: i === start })
  }
  return pieces
}

/** Whether `element` and its ancestors up to `root` are actually drawn and carry real text. */
function isReadable(element: Element, root: Element): boolean {
  if (element.closest('svg, script, style, noscript')) return false
  for (let el: Element | null = element; el && el !== root; el = el.parentElement) {
    const style = getComputedStyle(el)
    if (style.display === 'none' || style.visibility === 'hidden') return false
  }
  return true
}

const sides = [
  { width: 'borderTopWidth', style: 'borderTopStyle', color: 'borderTopColor' },
  { width: 'borderRightWidth', style: 'borderRightStyle', color: 'borderRightColor' },
  { width: 'borderBottomWidth', style: 'borderBottomStyle', color: 'borderBottomColor' },
  { width: 'borderLeftWidth', style: 'borderLeftStyle', color: 'borderLeftColor' },
] as const

/** Flat colour blocks and rules, and a list of the things on the page that a vector drawing couldn't reproduce. */
function scanBoxes(page: HTMLElement, origin: DOMRect, pageHeight: number): { shapes: Shape[]; unsupported: string[] } {
  const shapes: Shape[] = []
  const unsupported = new Set<string>()
  const push = (x: number, y: number, width: number, height: number, color: RGB) => {
    // The export pages are windows onto one tall document: keep what falls inside this one.
    const top = Math.max(y, 0)
    const bottom = Math.min(y + height, pageHeight)
    if (bottom > top && width > 0) shapes.push({ x, y: top, width, height: bottom - top, color })
  }

  for (const element of page.querySelectorAll('*')) {
    const tag = element.tagName.toLowerCase()
    if (tag === 'script' || tag === 'style' || element.closest('svg')) {
      if (tag === 'svg') unsupported.add('svg')
      continue
    }
    const style = getComputedStyle(element)
    if (style.display === 'none') continue
    if (tag === 'img' || tag === 'canvas' || tag === 'video' || tag === 'picture') {
      unsupported.add(tag)
      continue
    }
    if (style.transform !== 'none') unsupported.add('transform')
    if (style.filter !== 'none') unsupported.add('filter')
    if (style.boxShadow !== 'none') unsupported.add('shadow')
    if (style.backgroundImage !== 'none') unsupported.add('background image')
    if (style.clipPath !== 'none') unsupported.add('clip')
    if (style.mixBlendMode !== 'normal') unsupported.add('blend')
    if (style.opacity !== '1' && element.textContent?.trim()) unsupported.add('opacity')
    if (style.display === 'list-item' && style.listStyleType !== 'none') unsupported.add('list marker')
    if (style.columnCount !== 'auto') unsupported.add('columns')
    for (const pseudo of ['::before', '::after'] as const) {
      const content = getComputedStyle(element, pseudo).content
      if (content && content !== 'none' && content !== 'normal' && content !== '""') unsupported.add('generated content')
    }

    const rect = element.getBoundingClientRect()
    if (rect.width === 0 || rect.height === 0) continue
    const x = rect.left - origin.left
    const y = rect.top - origin.top

    const background = parseColor(style.backgroundColor)
    const hasBackground = background.alpha > 0
    if (hasBackground) {
      if (background.alpha < 1) unsupported.add('translucent background')
      else if (!(background.rgb[0] === 255 && background.rgb[1] === 255 && background.rgb[2] === 255)) push(x, y, rect.width, rect.height, background.rgb)
    }

    let visibleBorder = false
    sides.forEach((side, index) => {
      const width = parseFloat(style[side.width])
      if (!(width > 0) || style[side.style] === 'none' || style[side.style] === 'hidden') return
      const color = parseColor(style[side.color])
      if (color.alpha === 0) return
      visibleBorder = true
      if (color.alpha < 1 || style[side.style] !== 'solid') unsupported.add('border style')
      if (index === 0) push(x, y, rect.width, width, color.rgb)
      else if (index === 1) push(x + rect.width - width, y, width, rect.height, color.rgb)
      else if (index === 2) push(x, y + rect.height - width, rect.width, width, color.rgb)
      else push(x, y, width, rect.height, color.rgb)
    })
    // Rounded corners would have to be drawn as curves; a plain rectangle would not look like the preview.
    if ((hasBackground || visibleBorder) && parseFloat(style.borderTopLeftRadius) + parseFloat(style.borderTopRightRadius) + parseFloat(style.borderBottomLeftRadius) + parseFloat(style.borderBottomRightRadius) > 0) {
      unsupported.add('rounded corners')
    }
  }
  return { shapes, unsupported: [...unsupported] }
}

/**
 * Reads one rendered page. `pageHeight` clips what the page doesn't show: the export pages are windows onto the same
 * tall document, so each one also contains the text of its neighbours.
 */
export function collectPageContent(page: HTMLElement, pageHeight: number): PageContent {
  const origin = page.getBoundingClientRect()
  const runs: TextRun[] = []
  const inPage = (rect: { top: number; height: number }) => {
    const middle = rect.top - origin.top + rect.height / 2
    return middle >= 0 && middle < pageHeight
  }

  const walker = document.createTreeWalker(page, NodeFilter.SHOW_TEXT)
  for (let node = walker.nextNode() as Text | null; node; node = walker.nextNode() as Text | null) {
    const parent = node.parentElement
    if (!parent || !node.data.trim() || !isReadable(parent, page)) continue
    const style = getComputedStyle(parent)
    const fontSize = parseFloat(style.fontSize) || 12
    const color = parseColor(style.color)
    const look = {
      fontSize,
      color: color.rgb,
      bold: Number(style.fontWeight) >= 600 || style.fontWeight === 'bold',
      italic: style.fontStyle === 'italic' || style.fontStyle === 'oblique',
      underline: style.textDecorationLine.includes('underline'),
      font: fontKindOf(style.fontFamily),
    }
    // Words, grouped into lines: words of one text node that share a vertical position are one run.
    let line: Piece[] = []
    const flush = () => {
      if (line.length === 0) return
      const first = line[0].rect
      const last = line[line.length - 1].rect
      const text = line.map((p, i) => (i > 0 && p.startsWord ? ' ' : '') + p.text).join('')
      // Kept as the source characters here; the exporter decides which font, and so which characters, it can draw.
      const drawn = applyTextTransform(text.replace(/\s+/g, ' ').trim(), style.textTransform)
      if (drawn) {
        runs.push({
          ...look,
          text: drawn,
          x: first.left - origin.left,
          y: Math.min(...line.map((p) => p.rect.top)) - origin.top,
          width: last.right - first.left,
          height: Math.max(...line.map((p) => p.rect.height)),
        })
      }
      line = []
    }

    for (const match of node.data.matchAll(/\S+/g)) {
      const start = match.index
      for (const piece of wordPieces(node, start, start + match[0].length)) {
        if (!inPage(piece.rect)) continue
        const previous = line[line.length - 1]
        if (previous && Math.abs(previous.rect.top - piece.rect.top) > piece.rect.height / 2) flush()
        line.push(piece)
      }
    }
    flush()
  }

  const links: LinkBox[] = []
  for (const anchor of page.querySelectorAll<HTMLAnchorElement>('a[href]')) {
    let url: URL
    try {
      url = new URL(anchor.href)
    } catch {
      continue
    }
    if (!LINK_PROTOCOLS.has(url.protocol)) continue
    for (const rect of anchor.getClientRects()) {
      if (rect.width > 0 && inPage(rect)) {
        links.push({ url: url.href, x: rect.left - origin.left, y: rect.top - origin.top, width: rect.width, height: rect.height })
      }
    }
  }

  const { shapes, unsupported } = scanBoxes(page, origin, pageHeight)
  return { runs: runs.filter((run) => run.text.length > 0), links, shapes, unsupported }
}
