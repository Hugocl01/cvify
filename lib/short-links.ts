import { decryptShare, encryptShare } from '@/lib/share-crypto'

/** Browser-side client for the optional short links (see lib/server/share-api.ts). */

export interface ShareStatus {
  enabled: boolean
  ttlDays: number[]
  defaultTtlDays: number
  maxCiphertextChars: number
}

export interface ShortLinkRecord {
  id: string
  /** Proves ownership when revoking; kept only in this browser. */
  deleteToken: string
  /** The complete link, including the key in its fragment. */
  url: string
  expiresAt: number
  docId: string
  createdAt: number
}

const STORAGE_KEY = 'cvify-short-links'

export type ShortLinkError = 'disabled' | 'tooLarge' | 'rateLimited' | 'network' | 'server'

export class ShortLinkFailure extends Error {
  constructor(public code: ShortLinkError) {
    super(code)
  }
}

// ---- local registry of the links this browser created ----

export function readShortLinks(): ShortLinkRecord[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]') as ShortLinkRecord[]
    return Array.isArray(parsed) ? parsed.filter((l) => l && typeof l.id === 'string' && l.expiresAt > Date.now()) : []
  } catch {
    return []
  }
}

function writeShortLinks(links: ShortLinkRecord[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(links))
  } catch {
    // Not critical: the link itself still works; only the "revoke later" convenience is lost.
  }
}

export const saveShortLink = (link: ShortLinkRecord) => writeShortLinks([link, ...readShortLinks().filter((l) => l.id !== link.id)])
export const forgetShortLink = (id: string) => writeShortLinks(readShortLinks().filter((l) => l.id !== id))

// ---- API ----

export async function fetchShareStatus(): Promise<ShareStatus | null> {
  try {
    const response = await fetch('/api/share', { cache: 'no-store' })
    if (!response.ok) return null
    const status = (await response.json()) as ShareStatus
    return status.enabled ? status : null
  } catch {
    return null
  }
}

/** Encrypts `fragment` (the compressed document), uploads the ciphertext, and returns the finished link. */
export async function createShortLink(args: { fragment: string; ttlDays: number; origin: string; path: (id: string) => string }): Promise<{ id: string; deleteToken: string; expiresAt: number; url: string }> {
  const { ct, iv, key } = await encryptShare(args.fragment)

  let response: Response
  try {
    response = await fetch('/api/share', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ct, iv, ttlDays: args.ttlDays }) })
  } catch {
    throw new ShortLinkFailure('network')
  }
  if (response.status === 404) throw new ShortLinkFailure('disabled')
  if (response.status === 413) throw new ShortLinkFailure('tooLarge')
  if (response.status === 429) throw new ShortLinkFailure('rateLimited')
  if (!response.ok) throw new ShortLinkFailure('server')

  const { id, deleteToken, expiresAt } = (await response.json()) as { id: string; deleteToken: string; expiresAt: number }
  // The key rides in the fragment: browsers never send it to any server.
  return { id, deleteToken, expiresAt, url: `${args.origin}${args.path(id)}#${key}` }
}

export async function revokeShortLink(id: string, deleteToken: string): Promise<boolean> {
  try {
    const response = await fetch(`/api/share/${encodeURIComponent(id)}`, { method: 'DELETE', headers: { 'x-delete-token': deleteToken } })
    // 404 means it is already gone (expired or revoked elsewhere): the goal is met.
    return response.status === 204 || response.status === 404
  } catch {
    return false
  }
}

/** Fetches and decrypts a short link's payload. Returns the compressed-document fragment, or null if gone/invalid. */
export async function loadShortShare(id: string, key: string): Promise<string | null> {
  try {
    const response = await fetch(`/api/share/${encodeURIComponent(id)}`, { cache: 'no-store' })
    if (!response.ok) return null
    const { ct, iv } = (await response.json()) as { ct: string; iv: string }
    return await decryptShare({ ct, iv, key })
  } catch {
    return null
  }
}
