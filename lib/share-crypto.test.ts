import { describe, expect, it } from 'vitest'
import { decryptShare, encryptShare, fromBase64Url, toBase64Url } from './share-crypto'

describe('base64url', () => {
  it('round-trips arbitrary bytes without padding or url-unsafe characters', () => {
    const bytes = Uint8Array.from({ length: 256 }, (_, i) => i)
    const text = toBase64Url(bytes)
    expect(text).toMatch(/^[A-Za-z0-9_-]+$/)
    expect(Array.from(fromBase64Url(text))).toEqual(Array.from(bytes))
  })
})

describe('share encryption', () => {
  it('decrypts what it encrypted, including non-ASCII text', async () => {
    const text = 'Currículum de Ana Pérez — ñandú 日本語'
    expect(await decryptShare(await encryptShare(text))).toBe(text)
  })

  it('never puts the plaintext or the key in the uploaded parts', async () => {
    const secret = 'ana.perez@example.com'
    const { ct, iv, key } = await encryptShare(secret)
    expect(ct).not.toContain(secret)
    expect(ct + iv).not.toContain(key)
    expect(iv).toHaveLength(16)
    expect(key).toHaveLength(43)
  })

  it('uses a fresh key and IV every time', async () => {
    const [a, b] = await Promise.all([encryptShare('x'), encryptShare('x')])
    expect(a.key).not.toBe(b.key)
    expect(a.iv).not.toBe(b.iv)
    expect(a.ct).not.toBe(b.ct)
  })

  it('refuses a wrong key or tampered data', async () => {
    const a = await encryptShare('secreto')
    const other = await encryptShare('otro')
    expect(await decryptShare({ ...a, key: other.key })).toBeNull()
    const flipped = a.ct.slice(0, -2) + (a.ct.endsWith('AA') ? 'BB' : 'AA')
    expect(await decryptShare({ ...a, ct: flipped })).toBeNull()
    expect(await decryptShare({ ...a, key: 'no-es-una-clave' })).toBeNull()
  })
})
