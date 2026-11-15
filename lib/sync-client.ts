import { compressToEncodedURIComponent } from 'lz-string'
import { decompressUriBounded } from '@/lib/bounded-lz'
import { normalizeApplications } from '@/lib/applications'
import { normalizeDocument } from '@/lib/document-normalize'
import { decryptSync, deriveSyncKeys, encryptSync, type SyncKeys } from '@/lib/sync-crypto'
import { MAX_SYNC_CIPHERTEXT_CHARS } from '@/lib/sync-limits'
import { mergeSyncStates, type SyncState } from '@/lib/sync-merge'
import type { CvifyDocument } from '@/types/document'

/** Browser-side client for multi-device sync (see lib/server/sync-api.ts). */

export type SyncFailureCode = 'invalidCode' | 'disabled' | 'notFound' | 'tooLarge' | 'rateLimited' | 'forbidden' | 'conflict' | 'unreadable' | 'network' | 'server'

export class SyncError extends Error {
  constructor(public code: SyncFailureCode) {
    super(code)
  }
}

const BLOB_VERSION = 1
/** What a decrypted blob may expand to before it is treated as damaged. */
const MAX_BLOB_CHARS = 60_000_000
const MAX_ATTEMPTS = 4

export async function fetchSyncStatus(fetchImpl: typeof fetch = fetch): Promise<boolean> {
  try {
    const response = await fetchImpl('/api/sync', { cache: 'no-store' })
    return response.ok && ((await response.json()) as { enabled?: boolean }).enabled === true
  } catch {
    return false
  }
}

function serialize(state: SyncState): string {
  return compressToEncodedURIComponent(
    JSON.stringify({ v: BLOB_VERSION, documents: state.documents, tombstones: state.tombstones, applications: state.applications, applicationTombstones: state.applicationTombstones }),
  )
}

/** Reads a blob written by another device. Anything that isn't a well-formed one is `unreadable`, never silently empty. */
function parse(text: string): SyncState {
  try {
    const raw = decompressUriBounded(text, MAX_BLOB_CHARS)
    const parsed = raw ? (JSON.parse(raw) as { v?: unknown; documents?: unknown; tombstones?: unknown; applications?: unknown; applicationTombstones?: unknown }) : null
    if (!parsed || parsed.v !== BLOB_VERSION || !Array.isArray(parsed.documents)) throw new Error('shape')
    const documents: CvifyDocument[] = []
    for (const item of parsed.documents) {
      try {
        const doc = normalizeDocument(item)
        if (doc) documents.push(doc)
      } catch {
        // One damaged document shouldn't stop the others.
      }
    }
    const tombstonesOf = (raw: unknown) => {
      const out: Record<string, number> = {}
      if (raw && typeof raw === 'object') for (const [id, at] of Object.entries(raw)) if (typeof at === 'number' && Number.isFinite(at)) out[id] = at
      return out
    }
    const state: SyncState = { documents, tombstones: tombstonesOf(parsed.tombstones) }
    // Written by a device that syncs applications; older blobs simply don't have them.
    if (Array.isArray(parsed.applications)) {
      state.applications = normalizeApplications(parsed.applications)
      state.applicationTombstones = tombstonesOf(parsed.applicationTombstones)
    }
    return state
  } catch {
    throw new SyncError('unreadable')
  }
}

async function request(fetchImpl: typeof fetch, url: string, init?: RequestInit): Promise<Response> {
  try {
    return await fetchImpl(url, { cache: 'no-store', ...init })
  } catch {
    throw new SyncError('network')
  }
}

function failure(status: number): SyncError {
  if (status === 404) return new SyncError('disabled')
  if (status === 403) return new SyncError('forbidden')
  if (status === 413) return new SyncError('tooLarge')
  if (status === 429) return new SyncError('rateLimited')
  return new SyncError('server')
}

interface Remote {
  state: SyncState
  rev: number
}

/** How far the server's clock is ahead of this device's (negative: behind), from the response's `Date` header. Unknown without one. */
function clockSkew(response: Response, now: number): number | undefined {
  const date = Date.parse(response.headers.get('date') ?? '')
  return Number.isNaN(date) ? undefined : date - now
}

async function pull(fetchImpl: typeof fetch, keys: SyncKeys, observe: (response: Response) => void): Promise<Remote | null> {
  const response = await request(fetchImpl, `/api/sync/${keys.id}`)
  observe(response)
  if (response.status === 404) {
    // The API answers 404 both for "no such group" and "sync is off": the status endpoint tells them apart.
    return (await fetchSyncStatus(fetchImpl)) ? null : Promise.reject(new SyncError('disabled'))
  }
  if (!response.ok) throw failure(response.status)
  const { ct, iv, rev } = (await response.json()) as { ct: string; iv: string; rev: number }
  const plain = await decryptSync(keys, { ct, iv })
  if (plain === null) throw new SyncError('forbidden') // present, but not encrypted with this secret
  return { state: parse(plain), rev }
}

export interface SyncResult {
  state: SyncState
  /** The merged result differs from what this device had: the caller should apply it. */
  changedLocal: boolean
  /** Something was uploaded. */
  pushed: boolean
  /** Size of what was uploaded, as a share of the most the server accepts. Only known when something was uploaded. */
  usage?: number
  /** The server's clock minus this device's, in milliseconds, when the server said what time it is. */
  clockSkewMs?: number
}

/**
 * One round of sync: download what the other devices have, merge it with `local`, and upload the result if the
 * server's copy is behind. If another device uploads in between, the server refuses (conflict) and the round is
 * repeated on top of that device's changes, so nothing is overwritten.
 *
 * With `mustExist` it refuses to start a new group — joining with a mistyped code must fail, not quietly begin
 * syncing with nobody. With `create` it makes the group even if there is nothing to upload.
 */
export async function syncState(secret: Uint8Array, local: SyncState, options: { fetchImpl?: typeof fetch; mustExist?: boolean; create?: boolean; now?: number } = {}): Promise<SyncResult> {
  const fetchImpl = options.fetchImpl ?? fetch
  const keys = await deriveSyncKeys(secret)

  let clockSkewMs: number | undefined
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    const remote = await pull(fetchImpl, keys, (response) => (clockSkewMs = clockSkew(response, Date.now()) ?? clockSkewMs))
    if (!remote && options.mustExist) throw new SyncError('notFound')

    const merged = mergeSyncStates(local, remote?.state ?? { documents: [], tombstones: {} }, options.now)
    // A group that doesn't exist yet is created even when there is nothing to put in it, so that a second device
    // can join with the code right away.
    const worthUploading = remote
      ? merged.changesRemote
      : options.create || merged.state.documents.length > 0 || Object.keys(merged.state.tombstones).length > 0 || (merged.state.applications?.length ?? 0) > 0
    if (!worthUploading) return { state: merged.state, changedLocal: merged.changesLocal, pushed: false, clockSkewMs }

    const { ct, iv } = await encryptSync(keys, serialize(merged.state))
    if (ct.length > MAX_SYNC_CIPHERTEXT_CHARS) throw new SyncError('tooLarge') // no point asking the server
    const response = await request(fetchImpl, `/api/sync/${keys.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', 'x-write-token': keys.writeToken, 'x-if-rev': String(remote?.rev ?? 0) },
      body: JSON.stringify({ ct, iv }),
    })
    if (response.ok) return { state: merged.state, changedLocal: merged.changesLocal, pushed: true, usage: ct.length / MAX_SYNC_CIPHERTEXT_CHARS, clockSkewMs }
    if (response.status !== 409) throw failure(response.status)
    // Someone else wrote first: pull again and merge on top of their version.
  }
  throw new SyncError('conflict')
}

/** Removes the group's data from the server (the devices keep their own copies). */
export async function deleteRemoteSync(secret: Uint8Array, fetchImpl: typeof fetch = fetch): Promise<boolean> {
  const keys = await deriveSyncKeys(secret)
  try {
    const response = await request(fetchImpl, `/api/sync/${keys.id}`, { method: 'DELETE', headers: { 'x-write-token': keys.writeToken } })
    return response.status === 204
  } catch {
    return false
  }
}
