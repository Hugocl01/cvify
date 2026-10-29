import { beforeEach, describe, expect, it } from 'vitest'
import { defaultResumeData } from '@/lib/document-normalize'
import { MAX_SNAPSHOTS, SNAPSHOT_MIN_GAP_MS, maybeSnapshot, readSnapshots, withPhotoFrom } from './version-history'

// Minimal in-memory localStorage: vitest runs in node here.
const store = new Map<string, string>()
beforeEach(() => {
  store.clear()
  ;(globalThis as { localStorage?: unknown }).localStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
    removeItem: (k: string) => void store.delete(k),
  }
})

const withName = (fullName: string, photo: string | null = null) => ({
  ...defaultResumeData,
  personalInfo: { ...defaultResumeData.personalInfo, fullName, photo },
})

describe('maybeSnapshot', () => {
  it('stores the previous state when something changed', () => {
    expect(maybeSnapshot('a', withName('Ana'), withName('Ana B'), 1000)).toBe(true)
    expect(readSnapshots('a')).toHaveLength(1)
    expect(readSnapshots('a')[0].data).toMatchObject({ personalInfo: { fullName: 'Ana' } })
  })

  it('ignores identical states', () => {
    expect(maybeSnapshot('a', withName('Ana'), withName('Ana'), 1000)).toBe(false)
  })

  it('ignores a change that only touches the photo', () => {
    expect(maybeSnapshot('a', withName('Ana', 'data:x'), withName('Ana', 'data:y'), 1000)).toBe(false)
  })

  it('respects the minimum gap between snapshots', () => {
    maybeSnapshot('a', withName('v1'), withName('v2'), 1000)
    expect(maybeSnapshot('a', withName('v2'), withName('v3'), 1000 + SNAPSHOT_MIN_GAP_MS - 1)).toBe(false)
    expect(maybeSnapshot('a', withName('v2'), withName('v3'), 1000 + SNAPSHOT_MIN_GAP_MS)).toBe(true)
  })

  it('keeps only the most recent snapshots and never stores the photo', () => {
    for (let i = 0; i < MAX_SNAPSHOTS + 3; i++) {
      maybeSnapshot('a', withName(`v${i}`, 'data:photo'), withName(`v${i + 1}`), i * SNAPSHOT_MIN_GAP_MS)
    }
    const snaps = readSnapshots('a')
    expect(snaps).toHaveLength(MAX_SNAPSHOTS)
    expect(snaps.every((s) => s.data.personalInfo.photo === null)).toBe(true)
  })
})

describe('withPhotoFrom', () => {
  it('restores the current photo onto the snapshot', () => {
    const restored = withPhotoFrom(withName('Old'), withName('New', 'data:live'))
    expect(restored.personalInfo).toMatchObject({ fullName: 'Old', photo: 'data:live' })
  })
})
