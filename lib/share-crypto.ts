/**
 * End-to-end encryption for short share links. The browser encrypts the document with a fresh AES-GCM
 * key, uploads only the ciphertext, and puts the key in the link's `#fragment` — which browsers never
 * send to any server. So the server stores bytes it cannot read, and a leaked database reveals nothing.
 */

const ALGORITHM = 'AES-GCM'
const KEY_BITS = 256
const IV_BYTES = 12

export interface EncryptedShare {
  /** Ciphertext, base64url. */
  ct: string
  /** Initialisation vector, base64url (16 chars). */
  iv: string
  /** The key, base64url (43 chars) — goes in the link's fragment, never to the server. */
  key: string
}

export function toBase64Url(bytes: Uint8Array): string {
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

export function fromBase64Url(text: string): Uint8Array {
  const base64 = text.replace(/-/g, '+').replace(/_/g, '/')
  const binary = atob(base64 + '='.repeat((4 - (base64.length % 4)) % 4))
  return Uint8Array.from(binary, (char) => char.charCodeAt(0))
}

export async function encryptShare(plaintext: string): Promise<EncryptedShare> {
  const cryptoKey = await crypto.subtle.generateKey({ name: ALGORITHM, length: KEY_BITS }, true, ['encrypt'])
  const iv = crypto.getRandomValues(new Uint8Array(IV_BYTES))
  const ciphertext = await crypto.subtle.encrypt({ name: ALGORITHM, iv }, cryptoKey, new TextEncoder().encode(plaintext))
  const raw = await crypto.subtle.exportKey('raw', cryptoKey)
  return { ct: toBase64Url(new Uint8Array(ciphertext)), iv: toBase64Url(iv), key: toBase64Url(new Uint8Array(raw)) }
}

/** Returns null if the key is wrong or the data was altered (GCM authenticates it). */
export async function decryptShare({ ct, iv, key }: EncryptedShare): Promise<string | null> {
  try {
    const cryptoKey = await crypto.subtle.importKey('raw', fromBase64Url(key) as BufferSource, ALGORITHM, false, ['decrypt'])
    const plain = await crypto.subtle.decrypt({ name: ALGORITHM, iv: fromBase64Url(iv) as BufferSource }, cryptoKey, fromBase64Url(ct) as BufferSource)
    return new TextDecoder().decode(plain)
  } catch {
    return null
  }
}
