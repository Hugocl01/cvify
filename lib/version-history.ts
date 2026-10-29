import type { ResumeData } from '@/types/resume'
import type { CoverLetterData } from '@/types/cover-letter'

type DocData = ResumeData | CoverLetterData

export interface Snapshot {
  at: number
  data: DocData
}

const KEY_PREFIX = 'cvify-history-'
/** At most one snapshot per this window, so a long editing session yields a handful of useful restore points, not hundreds. */
export const SNAPSHOT_MIN_GAP_MS = 5 * 60 * 1000
export const MAX_SNAPSHOTS = 10

const keyFor = (docId: string) => `${KEY_PREFIX}${docId}`

/** Snapshots drop the photo (a base64 blob that would blow the localStorage quota); restoring keeps the current one. */
function stripPhoto(data: DocData): DocData {
  return { ...data, personalInfo: { ...data.personalInfo, photo: null } } as DocData
}

export function readSnapshots(docId: string): Snapshot[] {
  try {
    const raw = localStorage.getItem(keyFor(docId))
    if (!raw) return []
    const parsed = JSON.parse(raw) as Snapshot[]
    return Array.isArray(parsed) ? parsed.filter((s) => s && typeof s.at === 'number' && s.data) : []
  } catch {
    return []
  }
}

function writeSnapshots(docId: string, snapshots: Snapshot[]) {
  try {
    localStorage.setItem(keyFor(docId), JSON.stringify(snapshots))
  } catch {
    // Quota exceeded: history is a convenience, never worth surfacing an error for.
  }
}

/**
 * Records `previous` (the state *before* the edit burst that is being saved) as a restore
 * point, if it differs from `next` and enough time has passed since the last snapshot.
 * Returns whether a snapshot was stored.
 */
export function maybeSnapshot(docId: string, previous: DocData, next: DocData, now = Date.now()): boolean {
  const prev = stripPhoto(previous)
  if (JSON.stringify(prev) === JSON.stringify(stripPhoto(next))) return false

  const existing = readSnapshots(docId)
  const last = existing[existing.length - 1]
  if (last && now - last.at < SNAPSHOT_MIN_GAP_MS) return false
  if (last && JSON.stringify(last.data) === JSON.stringify(prev)) return false

  writeSnapshots(docId, [...existing, { at: now, data: prev }].slice(-MAX_SNAPSHOTS))
  return true
}

export function clearSnapshots(docId: string) {
  try {
    localStorage.removeItem(keyFor(docId))
  } catch {
    // ignore
  }
}

/** Puts the live photo back onto a snapshot's data before restoring it. */
export function withPhotoFrom(snapshot: DocData, current: DocData): DocData {
  return { ...snapshot, personalInfo: { ...snapshot.personalInfo, photo: current.personalInfo.photo } } as DocData
}
