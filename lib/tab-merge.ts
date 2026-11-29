import type { CvifyDocument } from '@/types/document'

/**
 * Merging the documents of two tabs of this browser. Each document is decided on its own: the version edited last
 * wins (`updatedAt`), and a deletion is remembered as a "tombstone" so something deleted in one tab doesn't come
 * back from another that still has it. A document edited *after* it was deleted elsewhere is kept: editing wins.
 */

export interface TabState {
  documents: CvifyDocument[]
  /** Document id → when it was deleted. */
  tombstones: Record<string, number>
}

/** Tombstones only have to outlive the other tabs' next reconcile; after this they are forgotten. */
export const TOMBSTONE_TTL_MS = 90 * 24 * 60 * 60 * 1000

export interface MergeResult {
  state: TabState
  /** The merged result differs from the local state: this device has something to apply. */
  changesLocal: boolean
  /** The merged result differs from the other state: the other side has something to receive. */
  changesRemote: boolean
}

interface Versioned {
  id: string
  updatedAt: number
}

function sameTombstones(a: Record<string, number>, b: Record<string, number>): boolean {
  const ids = Object.keys(a)
  return ids.length === Object.keys(b).length && ids.every((id) => a[id] === b[id])
}

function sameItems(a: Versioned[], b: Versioned[]): boolean {
  if (a.length !== b.length) return false
  const versions = new Map(b.map((item) => [item.id, item.updatedAt]))
  return a.every((item) => versions.get(item.id) === item.updatedAt)
}

function mergeById<T extends Versioned>(local: T[], remote: T[], localTombstones: Record<string, number>, remoteTombstones: Record<string, number>, now: number) {
  const mine = new Map(local.map((item) => [item.id, item]))
  const theirs = new Map(remote.map((item) => [item.id, item]))

  const tombstones: Record<string, number> = {}
  for (const [id, at] of [...Object.entries(remoteTombstones), ...Object.entries(localTombstones)]) {
    if (now - at < TOMBSTONE_TTL_MS) tombstones[id] = Math.max(at, tombstones[id] ?? 0)
  }

  const items: T[] = []
  // This device's order first, then what only the other device has.
  for (const id of new Set([...mine.keys(), ...theirs.keys()])) {
    const a = mine.get(id)
    const b = theirs.get(id)
    const winner = a && b ? (b.updatedAt > a.updatedAt ? b : a) : (a ?? b)!
    const deletedAt = tombstones[id]
    if (deletedAt !== undefined) {
      if (deletedAt >= winner.updatedAt) continue
      delete tombstones[id] // edited after the deletion: it lives
    }
    items.push(winner)
  }
  return { items, tombstones }
}

export function mergeTabStates(local: TabState, remote: TabState, now: number = Date.now()): MergeResult {
  const documents = mergeById(local.documents, remote.documents, local.tombstones, remote.tombstones, now)
  const state: TabState = { documents: documents.items, tombstones: documents.tombstones }

  const same = (other: TabState) => sameItems(state.documents, other.documents) && sameTombstones(state.tombstones, other.tombstones)
  return { state, changesLocal: !same(local), changesRemote: !same(remote) }
}
