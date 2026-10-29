import { createHash, randomBytes, timingSafeEqual } from 'node:crypto'
import type { ShareStore, StoredShare } from './share-store'

/**
 * The short-link API, written as plain functions over a `ShareStore` so it can be tested without Next.
 * The route files in app/api/share just call these.
 *
 * Abuse controls: a size cap, strict input formats, a per-IP rate limit, expiry on every record, and a
 * same-origin check on writes. The server can't read what it stores (end-to-end encrypted).
 */

export const TTL_DAYS = [7, 30, 90] as const
export const DEFAULT_TTL_DAYS = 30
/** Ciphertext cap in base64url characters (~150 KB of encrypted data): a CV without a photo is a few KB. */
export const MAX_CIPHERTEXT_CHARS = 200_000
export const RATE_LIMIT = { max: 20, windowSeconds: 3600 }

const BASE64URL = /^[A-Za-z0-9_-]+$/
const ID_PATTERN = /^[A-Za-z0-9_-]{8,16}$/
const DAY = 24 * 60 * 60

const json = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex', ...headers },
  })

const sha256 = (text: string) => createHash('sha256').update(text).digest('hex')

function sameOrigin(request: Request): boolean {
  const origin = request.headers.get('origin')
  if (!origin) return true // non-browser clients (and same-origin GETs) send none
  const host = request.headers.get('x-forwarded-host') ?? request.headers.get('host')
  try {
    return new URL(origin).host === host
  } catch {
    return false
  }
}

function clientIp(request: Request): string {
  return request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || request.headers.get('x-real-ip') || 'unknown'
}

export function status(store: ShareStore | null): Response {
  return json({ enabled: store !== null, ttlDays: TTL_DAYS, defaultTtlDays: DEFAULT_TTL_DAYS, maxCiphertextChars: MAX_CIPHERTEXT_CHARS })
}

export async function createShare(request: Request, store: ShareStore | null): Promise<Response> {
  if (!store) return json({ error: 'disabled' }, 404)
  if (!sameOrigin(request)) return json({ error: 'forbidden' }, 403)

  let body: { ct?: unknown; iv?: unknown; ttlDays?: unknown }
  try {
    body = await request.json()
  } catch {
    return json({ error: 'invalid_json' }, 400)
  }
  const { ct, iv } = body
  const ttlDays = body.ttlDays === undefined ? DEFAULT_TTL_DAYS : body.ttlDays
  if (typeof ct !== 'string' || typeof iv !== 'string' || !BASE64URL.test(ct) || !BASE64URL.test(iv) || iv.length !== 16) {
    return json({ error: 'invalid_payload' }, 400)
  }
  if (ct.length > MAX_CIPHERTEXT_CHARS) return json({ error: 'too_large' }, 413)
  if (!TTL_DAYS.includes(ttlDays as (typeof TTL_DAYS)[number])) return json({ error: 'invalid_ttl' }, 400)

  const bucket = Math.floor(Date.now() / (RATE_LIMIT.windowSeconds * 1000))
  const hits = await store.hit(`${clientIp(request)}:${bucket}`, RATE_LIMIT.windowSeconds)
  if (hits > RATE_LIMIT.max) return json({ error: 'rate_limited' }, 429, { 'Retry-After': String(RATE_LIMIT.windowSeconds) })

  const id = randomBytes(8).toString('base64url') // 11 chars, 64 bits
  const deleteToken = randomBytes(24).toString('base64url')
  const record: StoredShare = { ct, iv, deleteHash: sha256(deleteToken), createdAt: Date.now() }
  const ttlSeconds = (ttlDays as number) * DAY
  await store.put(id, record, ttlSeconds)
  return json({ id, deleteToken, expiresAt: Date.now() + ttlSeconds * 1000 }, 201)
}

export async function readShare(id: string, store: ShareStore | null): Promise<Response> {
  if (!store || !ID_PATTERN.test(id)) return json({ error: 'not_found' }, 404)
  const record = await store.get(id)
  if (!record) return json({ error: 'not_found' }, 404)
  return json({ ct: record.ct, iv: record.iv })
}

export async function deleteShare(request: Request, id: string, store: ShareStore | null): Promise<Response> {
  if (!store || !ID_PATTERN.test(id)) return json({ error: 'not_found' }, 404)
  if (!sameOrigin(request)) return json({ error: 'forbidden' }, 403)
  const token = request.headers.get('x-delete-token')
  const record = await store.get(id)
  if (!record) return json({ error: 'not_found' }, 404)

  const given = Buffer.from(sha256(token ?? ''), 'hex')
  const expected = Buffer.from(record.deleteHash, 'hex')
  if (!token || given.length !== expected.length || !timingSafeEqual(given, expected)) return json({ error: 'forbidden' }, 403)

  await store.delete(id)
  return new Response(null, { status: 204, headers: { 'Cache-Control': 'no-store' } })
}
