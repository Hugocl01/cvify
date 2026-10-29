import type { ResumeSettings, FontFamily } from '@/types/resume'

/**
 * The visual settings that survive into a Word file. Word can't use the web fonts or the CSS
 * layouts of the 24 templates, but font size, line height, spacing density, accent colour and
 * (for CVs) manual page breaks all have a faithful equivalent.
 */
export interface DocxStyle {
  /** Word font name. Word only has what is installed, so these are widely available ones. */
  font: string
  /** Hex without '#', for headings. */
  color: string
  /** Multiplier for font sizes (fontScale / 100). */
  sizeScale: number
  /** Multiplier for paragraph spacing (spacing / 100). */
  spacingScale: number
  /** Word "line" spacing in 240ths of a line (240 = single). */
  line: number
}

const WORD_FONTS: Record<FontFamily, string> = {
  sans: 'Calibri',
  serif: 'Georgia',
  mono: 'Courier New',
  editorial: 'Georgia',
  rounded: 'Calibri',
  display: 'Calibri',
}

export function docxStyleFrom(settings: Pick<ResumeSettings, 'fontFamily' | 'primaryColor' | 'fontScale' | 'spacing' | 'lineHeight'>): DocxStyle {
  const hex = /^#?([0-9a-f]{6})$/i.exec(settings.primaryColor.trim())
  return {
    font: WORD_FONTS[settings.fontFamily] ?? 'Calibri',
    color: hex ? hex[1].toUpperCase() : '000000',
    sizeScale: (settings.fontScale || 100) / 100,
    spacingScale: (settings.spacing || 100) / 100,
    line: Math.round(Math.min(2.2, Math.max(1, settings.lineHeight || 1.15)) * 240),
  }
}

/** Half-points for a base size in points, scaled. */
export const halfPoints = (style: DocxStyle, points: number) => Math.round(points * 2 * style.sizeScale)
/** Twips for a base spacing, scaled. */
export const twips = (style: DocxStyle, value: number) => Math.round(value * style.spacingScale)
