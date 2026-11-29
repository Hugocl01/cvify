import { describe, expect, it } from 'vitest'
import { createBlankDocument } from './document-normalize'
import { mergeTabStates, TOMBSTONE_TTL_MS, type TabState } from './tab-merge'
import type { CvifyDocument } from '@/types/document'

const NOW = 1_800_000_000_000
const DELETED = NOW - 10_000 // deletions are remembered by their real time, so tests keep them within the time to live
const doc = (id: string, updatedAt: number, name = id): CvifyDocument => ({ ...createBlankDocument('resume', name), id, updatedAt })
const state = (documents: CvifyDocument[], tombstones: Record<string, number> = {}): TabState => ({ documents, tombstones })
const ids = (s: TabState) => s.documents.map((d) => d.id)

describe('mergeTabStates', () => {
  it('keeps the version edited last', () => {
    const { state: merged } = mergeTabStates(state([doc('a', 100, 'viejo')]), state([doc('a', 200, 'nuevo')]), NOW)
    expect(merged.documents[0].name).toBe('nuevo')
    const { state: other } = mergeTabStates(state([doc('a', 300, 'local')]), state([doc('a', 200, 'remoto')]), NOW)
    expect(other.documents[0].name).toBe('local')
  })

  it('prefers this device on a tie', () => {
    const { state: merged } = mergeTabStates(state([doc('a', 100, 'local')]), state([doc('a', 100, 'remoto')]), NOW)
    expect(merged.documents[0].name).toBe('local')
  })

  it('unites the documents each device has, this device first', () => {
    const { state: merged } = mergeTabStates(state([doc('a', 1), doc('b', 1)]), state([doc('c', 1), doc('a', 1)]), NOW)
    expect(ids(merged)).toEqual(['a', 'b', 'c'])
  })

  it('does not bring back a document deleted on the other device', () => {
    const { state: merged, changesLocal } = mergeTabStates(state([doc('a', 100), doc('b', 100)]), state([doc('b', 100)], { a: DELETED }), NOW)
    expect(ids(merged)).toEqual(['b'])
    expect(merged.tombstones).toEqual({ a: DELETED })
    expect(changesLocal).toBe(true)
  })

  it('does not bring back a document deleted here either', () => {
    const { state: merged, changesRemote } = mergeTabStates(state([doc('b', 100)], { a: DELETED }), state([doc('a', 100), doc('b', 100)]), NOW)
    expect(ids(merged)).toEqual(['b'])
    expect(changesRemote).toBe(true)
  })

  it('lets an edit made after the deletion win, and forgets the tombstone', () => {
    const { state: merged } = mergeTabStates(state([doc('a', DELETED + 5000, 'editado después')]), state([], { a: DELETED }), NOW)
    expect(ids(merged)).toEqual(['a'])
    expect(merged.tombstones).toEqual({})
  })

  it('forgets tombstones after their time to live', () => {
    const old = NOW - TOMBSTONE_TTL_MS - 1
    const { state: merged } = mergeTabStates(state([], { a: old, b: NOW - 1000 }), state([]), NOW)
    expect(merged.tombstones).toEqual({ b: NOW - 1000 })
  })

  it('says whether either side has something to apply', () => {
    const same = mergeTabStates(state([doc('a', 100)]), state([doc('a', 100)]), NOW)
    expect(same).toMatchObject({ changesLocal: false, changesRemote: false })

    const remoteBehind = mergeTabStates(state([doc('a', 200)]), state([doc('a', 100)]), NOW)
    expect(remoteBehind).toMatchObject({ changesLocal: false, changesRemote: true })

    const localBehind = mergeTabStates(state([doc('a', 100)]), state([doc('a', 200)]), NOW)
    expect(localBehind).toMatchObject({ changesLocal: true, changesRemote: false })
  })

  it('is the same whichever device merges first', () => {
    const a = state([doc('x', 100, 'a-x'), doc('y', 300, 'a-y')], { z: DELETED })
    const b = state([doc('x', 200, 'b-x'), doc('y', 250, 'b-y'), doc('z', 100)])
    const ab = mergeTabStates(a, b, NOW).state
    const ba = mergeTabStates(b, a, NOW).state
    const summary = (s: TabState) => ({ docs: s.documents.map((d) => `${d.id}:${d.name}`).sort(), tombstones: s.tombstones })
    expect(summary(ab)).toEqual(summary(ba))
  })
})
