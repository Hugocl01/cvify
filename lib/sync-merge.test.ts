import { describe, expect, it } from 'vitest'
import { createBlankDocument } from './document-normalize'
import { mergeSyncStates, TOMBSTONE_TTL_MS, type SyncState } from './sync-merge'
import type { CvifyDocument } from '@/types/document'
import type { JobApplication } from '@/types/application'

const NOW = 1_800_000_000_000
const DELETED = NOW - 10_000 // deletions are remembered by their real time, so tests keep them within the time to live
const doc = (id: string, updatedAt: number, name = id): CvifyDocument => ({ ...createBlankDocument('resume', name), id, updatedAt })
const state = (documents: CvifyDocument[], tombstones: Record<string, number> = {}): SyncState => ({ documents, tombstones })
const ids = (s: SyncState) => s.documents.map((d) => d.id)

describe('mergeSyncStates', () => {
  it('keeps the version edited last', () => {
    const { state: merged } = mergeSyncStates(state([doc('a', 100, 'viejo')]), state([doc('a', 200, 'nuevo')]), NOW)
    expect(merged.documents[0].name).toBe('nuevo')
    const { state: other } = mergeSyncStates(state([doc('a', 300, 'local')]), state([doc('a', 200, 'remoto')]), NOW)
    expect(other.documents[0].name).toBe('local')
  })

  it('prefers this device on a tie', () => {
    const { state: merged } = mergeSyncStates(state([doc('a', 100, 'local')]), state([doc('a', 100, 'remoto')]), NOW)
    expect(merged.documents[0].name).toBe('local')
  })

  it('unites the documents each device has, this device first', () => {
    const { state: merged } = mergeSyncStates(state([doc('a', 1), doc('b', 1)]), state([doc('c', 1), doc('a', 1)]), NOW)
    expect(ids(merged)).toEqual(['a', 'b', 'c'])
  })

  it('does not bring back a document deleted on the other device', () => {
    const { state: merged, changesLocal } = mergeSyncStates(state([doc('a', 100), doc('b', 100)]), state([doc('b', 100)], { a: DELETED }), NOW)
    expect(ids(merged)).toEqual(['b'])
    expect(merged.tombstones).toEqual({ a: DELETED })
    expect(changesLocal).toBe(true)
  })

  it('does not bring back a document deleted here either', () => {
    const { state: merged, changesRemote } = mergeSyncStates(state([doc('b', 100)], { a: DELETED }), state([doc('a', 100), doc('b', 100)]), NOW)
    expect(ids(merged)).toEqual(['b'])
    expect(changesRemote).toBe(true)
  })

  it('lets an edit made after the deletion win, and forgets the tombstone', () => {
    const { state: merged } = mergeSyncStates(state([doc('a', DELETED + 5000, 'editado después')]), state([], { a: DELETED }), NOW)
    expect(ids(merged)).toEqual(['a'])
    expect(merged.tombstones).toEqual({})
  })

  it('forgets tombstones after their time to live', () => {
    const old = NOW - TOMBSTONE_TTL_MS - 1
    const { state: merged } = mergeSyncStates(state([], { a: old, b: NOW - 1000 }), state([]), NOW)
    expect(merged.tombstones).toEqual({ b: NOW - 1000 })
  })

  it('says whether either side has something to apply', () => {
    const same = mergeSyncStates(state([doc('a', 100)]), state([doc('a', 100)]), NOW)
    expect(same).toMatchObject({ changesLocal: false, changesRemote: false })

    const remoteBehind = mergeSyncStates(state([doc('a', 200)]), state([doc('a', 100)]), NOW)
    expect(remoteBehind).toMatchObject({ changesLocal: false, changesRemote: true })

    const localBehind = mergeSyncStates(state([doc('a', 100)]), state([doc('a', 200)]), NOW)
    expect(localBehind).toMatchObject({ changesLocal: true, changesRemote: false })
  })

  it('is the same whichever device merges first', () => {
    const a = state([doc('x', 100, 'a-x'), doc('y', 300, 'a-y')], { z: DELETED })
    const b = state([doc('x', 200, 'b-x'), doc('y', 250, 'b-y'), doc('z', 100)])
    const ab = mergeSyncStates(a, b, NOW).state
    const ba = mergeSyncStates(b, a, NOW).state
    const summary = (s: SyncState) => ({ docs: s.documents.map((d) => `${d.id}:${d.name}`).sort(), tombstones: s.tombstones })
    expect(summary(ab)).toEqual(summary(ba))
  })
})

describe('mergeSyncStates with applications', () => {
  const app = (id: string, updatedAt: number, company = id): JobApplication => ({
    id, company, role: 'Dev', status: 'applied', url: '', date: '2026-01-01', notes: '', followUpDate: '', resumeId: '', letterId: '', updatedAt,
  })
  const withApps = (applications: JobApplication[], applicationTombstones: Record<string, number> = {}): SyncState => ({ documents: [], tombstones: {}, applications, applicationTombstones })

  it('keeps the application edited last, and unites the rest', () => {
    const { state: merged } = mergeSyncStates(withApps([app('a', 300, 'local'), app('b', 1)]), withApps([app('a', 200, 'remoto'), app('c', 1)]), NOW)
    expect(merged.applications!.map((a) => `${a.id}:${a.company}`)).toEqual(['a:local', 'b:b', 'c:c'])
  })

  it('does not bring back an application deleted elsewhere', () => {
    const { state: merged, changesLocal } = mergeSyncStates(withApps([app('a', 100)]), withApps([], { a: DELETED }), NOW)
    expect(merged.applications).toEqual([])
    expect(merged.applicationTombstones).toEqual({ a: DELETED })
    expect(changesLocal).toBe(true)
  })

  it('treats a side that never synced applications as having none', () => {
    const { state: merged, changesRemote } = mergeSyncStates(withApps([app('a', 100)]), state([]), NOW)
    expect(merged.applications).toHaveLength(1)
    expect(changesRemote).toBe(true)
  })

  it("leaves applications out entirely when neither side has them (tabs of one browser)", () => {
    const { state: merged, changesLocal } = mergeSyncStates(state([doc('a', 1)]), state([doc('a', 1)]), NOW)
    expect(merged.applications).toBeUndefined()
    expect(changesLocal).toBe(false)
  })

  it("doesn't confuse a document id with an application id", () => {
    const { state: merged } = mergeSyncStates({ ...withApps([app('x', 100)]), documents: [doc('x', 100)] }, withApps([], {}), NOW)
    expect(merged.documents.map((d) => d.id)).toEqual(['x'])
    expect(merged.applications!.map((a) => a.id)).toEqual(['x'])
  })
})
