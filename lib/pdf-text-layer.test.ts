import { describe, expect, it } from 'vitest'
import { applyTextTransform, fontKindOf, needsUnicodeFont, toPdfText } from './pdf-text-layer'

describe('toPdfText', () => {
  it('keeps Spanish text and common CV punctuation as it is', () => {
    const text = 'Ingeniería de Diseño — «Año» 2020–2023 • “Líder” · 50 % €'
    expect(toPdfText(text)).toBe(text)
  })

  it('collapses whitespace and removes invisible characters', () => {
    expect(toPdfText('  Ana  \n  Pérez​  ')).toBe('Ana Pérez')
    expect(toPdfText('soft­hyphen')).toBe('softhyphen')
  })

  it('strips accents from letters the font lacks and drops what it cannot draw', () => {
    expect(toPdfText('Łódź Wrocław')).toBe('Lódz Wroclaw')
    expect(toPdfText('日本語 CV')).toBe('CV')
    expect(toPdfText('🚀 Launch')).toBe('Launch')
  })
})

describe('toPdfText with the Unicode font', () => {
  it('keeps what Liberation Sans covers: Latin extended, Greek, Cyrillic', () => {
    expect(toPdfText('Łódź Wrocław', true)).toBe('Łódź Wrocław')
    expect(toPdfText('Αθήνα Москва', true)).toBe('Αθήνα Москва')
  })

  it('still drops what even that font cannot draw', () => {
    expect(toPdfText('日本語 CV 🚀', true)).toBe('CV')
  })
})

describe('needsUnicodeFont', () => {
  it('is false for anything the built-in fonts draw', () => {
    expect(needsUnicodeFont('Ingeniería de Diseño — «Año» 2020–2023 • €')).toBe(false)
  })

  it('is true for letters only the bundled font has', () => {
    expect(needsUnicodeFont('Łukasz Kowalski')).toBe(true)
    expect(needsUnicodeFont('Иван Петров')).toBe(true)
  })

  it("is false for text no font here could draw, so we don't load one for nothing", () => {
    expect(needsUnicodeFont('日本語')).toBe(false)
  })
})

describe('fontKindOf', () => {
  it.each([
    ['Inter, system-ui, sans-serif', 'sans'],
    ['Lora, Georgia, serif', 'serif'],
    ['"Playfair Display", Georgia, serif', 'serif'],
    ['"IBM Plex Mono", ui-monospace, monospace', 'mono'],
    ['Quicksand, system-ui, sans-serif', 'sans'],
    ['ui-monospace, SFMono-Regular, monospace', 'mono'],
  ])('%s → %s', (family, kind) => {
    expect(fontKindOf(family)).toBe(kind)
  })
})

describe('applyTextTransform', () => {
  it('follows the CSS rule the page was drawn with', () => {
    expect(applyTextTransform('experiencia', 'uppercase')).toBe('EXPERIENCIA')
    expect(applyTextTransform('Ana PÉREZ', 'lowercase')).toBe('ana pérez')
    expect(applyTextTransform('ana pérez', 'capitalize')).toBe('Ana Pérez')
    expect(applyTextTransform('ana', 'none')).toBe('ana')
  })
})
