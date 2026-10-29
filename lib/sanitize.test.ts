import { describe, expect, it } from 'vitest'
import { clampNumber, safeHref, sanitizeColor, sanitizePhoto } from './sanitize'

describe('safeHref', () => {
  it('keeps http(s) and mailto links', () => {
    expect(safeHref('https://example.com/cv')).toBe('https://example.com/cv')
    expect(safeHref('http://example.com')).toBe('http://example.com/')
    expect(safeHref('mailto:ana@example.com')).toBe('mailto:ana@example.com')
  })

  it('adds https to a bare domain', () => {
    expect(safeHref('elenamarin.design')).toBe('https://elenamarin.design/')
    expect(safeHref('github.com/ana/proyecto')).toBe('https://github.com/ana/proyecto')
  })

  it.each([
    'javascript:alert(1)',
    'JaVaScRiPt:alert(1)',
    ' javascript:alert(1)',
    'java\nscript:alert(1)',
    'data:text/html,<script>alert(1)</script>',
    'vbscript:msgbox(1)',
    'file:///etc/passwd',
    'ftp://example.com',
    '//evil.example.com',
    'not a url',
    '',
    '   ',
  ])('rejects %j', (input) => {
    expect(safeHref(input)).toBeUndefined()
  })

  it('rejects non-strings and absurdly long values', () => {
    expect(safeHref(null)).toBeUndefined()
    expect(safeHref({ href: 'https://x.com' })).toBeUndefined()
    expect(safeHref('https://example.com/' + 'a'.repeat(3000))).toBeUndefined()
  })
})

describe('sanitizePhoto', () => {
  it('keeps inline raster images', () => {
    for (const mime of ['png', 'jpeg', 'jpg', 'webp', 'gif']) {
      const photo = `data:image/${mime};base64,AAAA/+9z==`
      expect(sanitizePhoto(photo)).toBe(photo)
    }
  })

  it.each([
    'https://tracker.example.com/pixel.gif',
    '//tracker.example.com/pixel.gif',
    'javascript:alert(1)',
    'data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=', // SVG can carry script
    'data:text/html;base64,PHNjcmlwdD4=',
    'data:image/png;base64,AAAA"><script>',
    'data:image/png;base64,AA AA',
    'blob:https://x/1',
  ])('drops %j', (input) => {
    expect(sanitizePhoto(input)).toBeNull()
  })

  it('handles a multi-megabyte photo quickly', () => {
    const big = `data:image/png;base64,${'A'.repeat(6 * 1024 * 1024)}`
    const start = performance.now()
    expect(sanitizePhoto(big)).toBe(big)
    expect(performance.now() - start).toBeLessThan(500)
  })

  it('treats non-strings as no photo', () => {
    expect(sanitizePhoto(undefined)).toBeNull()
    expect(sanitizePhoto(42)).toBeNull()
  })
})

describe('sanitizeColor / clampNumber', () => {
  it('only lets a plain hex colour through', () => {
    expect(sanitizeColor('#0A66C2', '#000000')).toBe('#0A66C2')
    expect(sanitizeColor('red', '#000000')).toBe('#000000')
    expect(sanitizeColor('#fff', '#000000')).toBe('#000000')
    expect(sanitizeColor('url(https://evil.example/x)', '#123456')).toBe('#123456')
    expect(sanitizeColor('#0A66C2; background: url(x)', '#123456')).toBe('#123456')
  })

  it('clamps numbers and ignores junk', () => {
    expect(clampNumber(500, 60, 130, 100)).toBe(130)
    expect(clampNumber(-5, 60, 130, 100)).toBe(60)
    expect(clampNumber('90', 60, 130, 100)).toBe(100)
    expect(clampNumber(NaN, 60, 130, 100)).toBe(100)
  })
})
