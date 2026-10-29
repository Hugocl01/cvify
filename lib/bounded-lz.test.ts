import { compressToEncodedURIComponent, decompressFromEncodedURIComponent } from 'lz-string'
import { describe, expect, it } from 'vitest'
import { decompressUriBounded } from './bounded-lz'

const LIMIT = 1_000_000

describe('decompressUriBounded', () => {
  it('reads exactly what lz-string writes, for a range of inputs', () => {
    const samples = [
      'a',
      'hola mundo',
      'Currículum — Ñandú 日本語 🚀',
      JSON.stringify({ app: 'cvify', kind: 'resume', data: { name: 'Ana', skills: Array.from({ length: 200 }, (_, i) => `habilidad ${i}`) } }),
      'abc'.repeat(5000),
      Array.from({ length: 3000 }, (_, i) => String.fromCharCode(32 + ((i * 7919) % 5000))).join(''),
    ]
    for (const text of samples) {
      const packed = compressToEncodedURIComponent(text)
      expect(decompressUriBounded(packed, LIMIT)).toBe(text)
      expect(decompressUriBounded(packed, LIMIT)).toBe(decompressFromEncodedURIComponent(packed))
    }
  })

  it('stays identical to lz-string on many random strings', () => {
    let seed = 42
    const rand = () => (seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296
    for (let n = 0; n < 150; n++) {
      const text = Array.from({ length: 1 + Math.floor(rand() * 400) }, () => String.fromCharCode(Math.floor(rand() * (rand() < 0.5 ? 128 : 60000)))).join('')
      expect(decompressUriBounded(compressToEncodedURIComponent(text), LIMIT)).toBe(text)
    }
  })

  it('refuses output beyond the limit, quickly', () => {
    const bomb = compressToEncodedURIComponent('a'.repeat(600_000)) // a few KB that expand to 600 KB
    expect(bomb.length).toBeLessThan(5_000)
    const start = performance.now()
    expect(decompressUriBounded(bomb, 50_000)).toBeNull()
    expect(performance.now() - start).toBeLessThan(500)
    // …and the same data is fine when the limit allows it.
    expect(decompressUriBounded(bomb, 1_000_000)?.length).toBe(600_000)
  })

  it('returns null for garbage, truncated or empty input instead of throwing', () => {
    expect(decompressUriBounded('', LIMIT)).toBeNull()
    expect(decompressUriBounded('%%%not-valid%%%', LIMIT)).toBeNull()
    const packed = compressToEncodedURIComponent('un texto bastante largo '.repeat(50))
    expect(decompressUriBounded(packed.slice(0, 30), LIMIT)).toBeNull()
  })
})
