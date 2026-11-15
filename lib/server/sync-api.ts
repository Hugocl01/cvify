import { createHash, timingSafeEqual } from 'node:crypto'
import { MAX_SYNC_CIPHERTEXT_CHARS } from '@/lib/sync-limits'
import { logEvent } from './log'
import { rateLimitKey, sameOrigin } from './request'
import type { ShareStore } from './share-store'
import type { SyncRecord, SyncStore } from './sync-store'

/**
 * The sync API as plain functions over a `SyncStore`, so it can be tested without Next (the route files just call these).
 *
 * A sync group is one encrypted blob (all the user's documents) that the user's own devices read and replace.
 * The id and the write token are both derived from a secret only those devices hold (lib/sync-crypto.ts);
 * the server sees ciphertext, the id, and a hash of the write token. Abuse controls: a size cap, strict input
 * formats, per-IP rate limits, expiry, and a same-origin check on writes.
 */

export { MAX_SYNC_CIPHERTEXT_CHARS }
export const SYNC_TTL_SECONDS = 180 * 24 * 60 * 60
export const SYNC_RATE_LIMIT = { reads: 600, writes: 120, windowSeconds: 3600 }

const BASE64URL = /^[A-Za-z0-9_-]+$/
const ID_PATTERN = /^[A-Za-z0-9_-]{22}$/
const TOKEN_PATTERN = /^[A-Za-z0-9_-]{43}$/

const json = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex', ...headers },
  })

const sha256 = (text: string) => createHash('sha256').update(text).digest('hex')

function tokenMatches(token: string | null, writeHash: string): boolean {
  if (!token || !TOKEN_PATTERN.test(token)) return false
  const given = Buffer.from(sha256(token), 'hex')
  const expected = Buffer.from(writeHash, 'hex')
  return given.length === expected.length && timingSafeEqual(given, expected)
}

async function limited(request: Request, kind: 'reads' | 'writes', limits: ShareStore | null): Promise<boolean> {
  if (!limits) return false
  const bucket = Math.floor(Date.now() / (SYNC_RATE_LIMIT.windowSeconds * 1000))
  const hits = await limits.hit(`sync-${kind}:${rateLimitKey(request)}:${bucket}`, SYNC_RATE_LIMIT.windowSeconds)
  const over = hits > SYNC_RATE_LIMIT[kind]
  if (over) logEvent('warn', 'sync_rate_limited', { kind })
  return over
}

export function syncStatus(store: SyncStore | null): Response {
  return json({ enabled: store !== null, maxCiphertextChars: MAX_SYNC_CIPHERTEXT_CHARS })
}

export async function readSync(request: Request, id: string, store: SyncStore | null, limits: ShareStore | null): Promise<Response> {
  if (!store || !ID_PATTERN.test(id)) return json({ error: 'not_found' }, 404)
  if (await limited(request, 'reads', limits)) return json({ error: 'rate_limited' }, 429, { 'Retry-After': String(SYNC_RATE_LIMIT.windowSeconds) })
  const record = await store.get(id)
  if (!record) return json({ error: 'not_found' }, 404)
  return json({ ct: record.ct, iv: record.iv, rev: record.rev })
}

export async function writeSync(request: Request, id: string, store: SyncStore | null, limits: ShareStore | null): Promise<Response> {
  if (!store || !ID_PATTERN.test(id)) return json({ error: 'not_found' }, 404)
  if (!sameOrigin(request)) return json({ error: 'forbidden' }, 403)

  const token = request.headers.get('x-write-token')
  const revHeader = request.headers.get('x-if-rev')
  if (!token || !TOKEN_PATTERN.test(token) || !revHeader || !/^\d{1,15}$/.test(revHeader)) return json({ error: 'invalid_payload' }, 400)
  const expectedRev = Number(revHeader)

  let body: { ct?: unknown; iv?: unknown }
  try {
    body = await request.json()
  } catch {
    return json({ error: 'invalid_json' }, 400)
  }
  const { ct, iv } = body
  if (typeof ct !== 'string' || typeof iv !== 'string' || !BASE64URL.test(ct) || !BASE64URL.test(iv) || iv.length !== 16) return json({ error: 'invalid_payload' }, 400)
  if (ct.length > MAX_SYNC_CIPHERTEXT_CHARS) return json({ error: 'too_large' }, 413)

  if (await limited(request, 'writes', limits)) return json({ error: 'rate_limited' }, 429, { 'Retry-After': String(SYNC_RATE_LIMIT.windowSeconds) })

  const current = await store.get(id)
  // Whoever creates the group fixes the write token; everyone after has to prove they know it.
  if (current && !tokenMatches(token, current.writeHash)) {
    logEvent('warn', 'sync_write_refused')
    return json({ error: 'forbidden' }, 403)
  }
  if ((current?.rev ?? 0) !== expectedRev) return json({ error: 'conflict', rev: current?.rev ?? 0 }, 409)

  const record: SyncRecord = { ct, iv, rev: expectedRev + 1, writeHash: current?.writeHash ?? sha256(token), updatedAt: Date.now() }
  // The check above is a courtesy for a clean error; the store's compare-and-set is what makes the race safe.
  if (!(await store.putIfRev(id, record, expectedRev, SYNC_TTL_SECONDS))) return json({ error: 'conflict', rev: (await store.get(id))?.rev ?? 0 }, 409)
  return json({ rev: record.rev })
}

export async function deleteSync(request: Request, id: string, store: SyncStore | null): Promise<Response> {
  if (!store || !ID_PATTERN.test(id)) return json({ error: 'not_found' }, 404)
  if (!sameOrigin(request)) return json({ error: 'forbidden' }, 403)
  const current = await store.get(id)
  if (!current) return new Response(null, { status: 204, headers: { 'Cache-Control': 'no-store' } })
  if (!tokenMatches(request.headers.get('x-write-token'), current.writeHash)) return json({ error: 'forbidden' }, 403)
  await store.delete(id)
  return new Response(null, { status: 204, headers: { 'Cache-Control': 'no-store' } })
}
