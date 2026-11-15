import { describe, expect, it } from 'vitest'
import { decryptSync, deriveSyncKeys, encryptSync, newSyncCode, parseSyncCode } from './sync-crypto'

describe('sync code', () => {
  it('is 32 readable characters in groups of four', () => {
    expect(newSyncCode()).toMatch(/^([A-Z2-7]{4}-){7}[A-Z2-7]{4}$/)
  })

  it('is different every time', () => {
    expect(newSyncCode()).not.toBe(newSyncCode())
  })

  it('reads back the same secret however a person types it', () => {
    const code = newSyncCode()
    const secret = parseSyncCode(code)!
    expect(secret).toHaveLength(20)
    expect(Array.from(parseSyncCode(code.toLowerCase())!)).toEqual(Array.from(secret))
    expect(Array.from(parseSyncCode(code.replace(/-/g, ' '))!)).toEqual(Array.from(secret))
    expect(Array.from(parseSyncCode(code.replace(/-/g, ''))!)).toEqual(Array.from(secret))
    expect(Array.from(parseSyncCode(`  ${code}\n`)!)).toEqual(Array.from(secret))
  })

  it.each(['', 'ABCD', 'hola mundo', 'ABCD-EFGH-IJKL-MNOP-QRST-UVWX-YZ23-4561', 'ABCD-EFGH-IJKL-MNOP-QRST-UVWX-YZ23-456'])('rejects %j', (input) => {
    expect(parseSyncCode(input)).toBeNull()
  })

  it("can't tell a typo from another code", () => {
    // Every 32-character base32 string is a valid secret, so a mistyped one just derives a different group.
    // That is why joining must fail when no such group exists (see syncState's `mustExist`).
    const code = newSyncCode().replace(/-/g, '')
    const typo = (code[0] === 'A' ? 'B' : 'A') + code.slice(1)
    expect(parseSyncCode(typo)).not.toBeNull()
  })
})

describe('derived keys', () => {
  const secret = parseSyncCode(newSyncCode())!

  it('are the same on every device that knows the secret', async () => {
    const [a, b] = await Promise.all([deriveSyncKeys(secret), deriveSyncKeys(secret)])
    expect(a.id).toBe(b.id)
    expect(a.writeToken).toBe(b.writeToken)
  })

  it('have the shapes the server expects, and keep the address apart from the write token', async () => {
    const { id, writeToken } = await deriveSyncKeys(secret)
    expect(id).toMatch(/^[A-Za-z0-9_-]{22}$/)
    expect(writeToken).toMatch(/^[A-Za-z0-9_-]{43}$/)
    expect(id).not.toBe(writeToken.slice(0, 22)) // knowing where the data lives must not reveal how to write to it
  })

  it('differ between secrets', async () => {
    const other = await deriveSyncKeys(parseSyncCode(newSyncCode())!)
    const mine = await deriveSyncKeys(secret)
    expect(other.id).not.toBe(mine.id)
    expect(other.writeToken).not.toBe(mine.writeToken)
  })
})

describe('encryption', () => {
  it('round-trips text, including non-ASCII', async () => {
    const keys = await deriveSyncKeys(parseSyncCode(newSyncCode())!)
    const text = 'Currículum de Ana — 日本語 ñandú'
    expect(await decryptSync(keys, await encryptSync(keys, text))).toBe(text)
  })

  it('never puts the plaintext in the uploaded data, and uses a fresh IV each time', async () => {
    const keys = await deriveSyncKeys(parseSyncCode(newSyncCode())!)
    const a = await encryptSync(keys, 'ana.perez@example.com')
    const b = await encryptSync(keys, 'ana.perez@example.com')
    expect(a.ct).not.toContain('ana')
    expect(a.iv).toHaveLength(16)
    expect(a.iv).not.toBe(b.iv)
    expect(a.ct).not.toBe(b.ct)
  })

  it('refuses another secret and tampered data', async () => {
    const mine = await deriveSyncKeys(parseSyncCode(newSyncCode())!)
    const theirs = await deriveSyncKeys(parseSyncCode(newSyncCode())!)
    const data = await encryptSync(mine, 'secreto')
    expect(await decryptSync(theirs, data)).toBeNull()
    const flipped = data.ct.slice(0, -2) + (data.ct.endsWith('AA') ? 'BB' : 'AA')
    expect(await decryptSync(mine, { ...data, ct: flipped })).toBeNull()
  })
})
