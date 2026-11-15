import type { CvifyDocument } from '@/types/document'
import type { JobApplication } from '@/types/application'

/**
 * Merging the data of two devices. Each item (a document, an application) is decided on its own: the version
 * edited last wins (`updatedAt`), and a deletion is remembered as a "tombstone" so something deleted on one
 * device doesn't come back from another that still has it. An item edited *after* it was deleted elsewhere is
 * kept: editing wins.
 */

export interface SyncState {
  documents: CvifyDocument[]
  /** Document id → when it was deleted. */
  tombstones: Record<string, number>
  /** Left out when the caller only syncs documents (tabs of one browser share applications already). */
  applications?: JobApplication[]
  applicationTombstones?: Record<string, number>
}

/** Tombstones only have to outlive the devices' next sync; after this they are forgotten. */
export const TOMBSTONE_TTL_MS = 90 * 24 * 60 * 60 * 1000

export interface MergeResult {
  state: SyncState
  /** The merged result differs from the local state: this device has something to apply. */
  changesLocal: boolean
  /** The merged result differs from the remote state: the server has something to receive. */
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

export function mergeSyncStates(local: SyncState, remote: SyncState, now: number = Date.now()): MergeResult {
  const documents = mergeById(local.documents, remote.documents, local.tombstones, remote.tombstones, now)
  const state: SyncState = { documents: documents.items, tombstones: documents.tombstones }

  const withApplications = local.applications !== undefined || remote.applications !== undefined
  if (withApplications) {
    const applications = mergeById(local.applications ?? [], remote.applications ?? [], local.applicationTombstones ?? {}, remote.applicationTombstones ?? {}, now)
    state.applications = applications.items
    state.applicationTombstones = applications.tombstones
  }

  const same = (other: SyncState) =>
    sameItems(state.documents, other.documents) &&
    sameTombstones(state.tombstones, other.tombstones) &&
    (!withApplications ||
      (sameItems(state.applications ?? [], other.applications ?? []) && sameTombstones(state.applicationTombstones ?? {}, other.applicationTombstones ?? {})))
  return { state, changesLocal: !same(local), changesRemote: !same(remote) }
}
