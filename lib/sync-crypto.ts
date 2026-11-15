import { fromBase64Url, toBase64Url } from '@/lib/share-crypto'

/**
 * Keys for multi-device sync. The user's devices share one secret — the "sync code" — and everything else is
 * derived from it: the blob's address, the token that proves a writer knows the secret, and the AES key that
 * encrypts the data. The server never sees the secret or the AES key; it holds an address, a hash of the
 * write token and ciphertext, so a leaked database reveals nothing about the documents.
 */

const SECRET_BYTES = 20 // 160 bits
const SALT = new TextEncoder().encode('cvify-sync-v1')
const BASE32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'
const GROUP = 4

function toBase32(bytes: Uint8Array): string {
  let bits = 0
  let value = 0
  let out = ''
  for (const byte of bytes) {
    value = (value << 8) | byte
    bits += 8
    while (bits >= 5) {
      out += BASE32[(value >>> (bits - 5)) & 31]
      bits -= 5
    }
  }
  if (bits > 0) out += BASE32[(value << (5 - bits)) & 31]
  return out
}

function fromBase32(text: string): Uint8Array | null {
  let bits = 0
  let value = 0
  const out: number[] = []
  for (const char of text) {
    const index = BASE32.indexOf(char)
    if (index < 0) return null
    value = (value << 5) | index
    bits += 5
    if (bits >= 8) {
      out.push((value >>> (bits - 8)) & 255)
      bits -= 8
    }
  }
  return Uint8Array.from(out)
}

/** A fresh secret as a code people can read out or type: `ABCD-EFGH-…` (32 characters in groups of four). */
export function newSyncCode(): string {
  const text = toBase32(crypto.getRandomValues(new Uint8Array(SECRET_BYTES)))
  return text.match(new RegExp(`.{1,${GROUP}}`, 'g'))!.join('-')
}

/** Reads a code typed or pasted by a person (any case, with or without the dashes and spaces). Null if it isn't one. */
export function parseSyncCode(input: string): Uint8Array | null {
  const text = input.toUpperCase().replace(/[\s-]/g, '')
  const bytes = fromBase32(text)
  return bytes && bytes.length === SECRET_BYTES && toBase32(bytes) === text ? bytes : null
}

export interface SyncKeys {
  /** Where the blob lives on the server (22 base64url characters). */
  id: string
  /** Proves the writer knows the secret (43 base64url characters); the server keeps only its hash. */
  writeToken: string
  key: CryptoKey
}

export async function deriveSyncKeys(secret: Uint8Array): Promise<SyncKeys> {
  const base = await crypto.subtle.importKey('raw', secret as BufferSource, 'HKDF', false, ['deriveBits', 'deriveKey'])
  const params = (info: string) => ({ name: 'HKDF', hash: 'SHA-256', salt: SALT, info: new TextEncoder().encode(info) })
  const [id, writeToken, key] = await Promise.all([
    crypto.subtle.deriveBits(params('id'), base, 128),
    crypto.subtle.deriveBits(params('write'), base, 256),
    crypto.subtle.deriveKey(params('encrypt'), base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']),
  ])
  return { id: toBase64Url(new Uint8Array(id)), writeToken: toBase64Url(new Uint8Array(writeToken)), key }
}

export async function encryptSync(keys: SyncKeys, plaintext: string): Promise<{ ct: string; iv: string }> {
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, keys.key, new TextEncoder().encode(plaintext))
  return { ct: toBase64Url(new Uint8Array(ct)), iv: toBase64Url(iv) }
}

/** The plaintext, or null when the data wasn't encrypted with this secret or was altered. */
export async function decryptSync(keys: SyncKeys, data: { ct: string; iv: string }): Promise<string | null> {
  try {
    const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: fromBase64Url(data.iv) as BufferSource }, keys.key, fromBase64Url(data.ct) as BufferSource)
    return new TextDecoder().decode(plain)
  } catch {
    return null
  }
}
