// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest'
import { resetBrowserStorage } from '@/hooks/test-utils'
import { defaultResumeData } from '@/lib/document-normalize'
import {
  MAX_FALLBACK_SNAPSHOTS,
  MAX_SNAPSHOTS,
  SNAPSHOT_MIN_GAP_MS,
  __resetVersionHistoryForTests,
  clearSnapshots,
  maybeSnapshot,
  readSnapshots,
  withPhotoFrom,
  type Snapshot,
} from './version-history'

beforeEach(resetBrowserStorage)

const withName = (fullName: string, photo: string | null = null) => ({
  ...defaultResumeData,
  personalInfo: { ...defaultResumeData.personalInfo, fullName, photo },
})

/** As if the page had been reloaded: nothing cached in memory, same storage. */
const reload = () => __resetVersionHistoryForTests()

describe('maybeSnapshot', () => {
  it('stores the previous state when something changed, and it survives a reload', async () => {
    expect(await maybeSnapshot('a', withName('Ana'), withName('Ana B'), 1000)).toBe(true)
    reload()
    const snaps = await readSnapshots('a')
    expect(snaps).toHaveLength(1)
    expect(snaps[0].data).toMatchObject({ personalInfo: { fullName: 'Ana' } })
  })

  it('ignores identical states', async () => {
    expect(await maybeSnapshot('a', withName('Ana'), withName('Ana'), 1000)).toBe(false)
  })

  it('keeps the photo, and a photo-only change is worth a version', async () => {
    expect(await maybeSnapshot('a', withName('Ana', 'data:x'), withName('Ana', 'data:y'), 1000)).toBe(true)
    const [snap] = await readSnapshots('a')
    expect(snap.photoKept).toBe(true)
    expect(snap.data.personalInfo.photo).toBe('data:x')
  })

  it('respects the minimum gap between snapshots, also after a reload', async () => {
    await maybeSnapshot('a', withName('v1'), withName('v2'), 1000)
    expect(await maybeSnapshot('a', withName('v2'), withName('v3'), 1000 + SNAPSHOT_MIN_GAP_MS - 1)).toBe(false)
    reload()
    expect(await maybeSnapshot('a', withName('v2'), withName('v3'), 1000 + SNAPSHOT_MIN_GAP_MS - 1)).toBe(false)
    expect(await maybeSnapshot('a', withName('v2'), withName('v3'), 1000 + SNAPSHOT_MIN_GAP_MS)).toBe(true)
  })

  it('keeps only the most recent versions', async () => {
    for (let i = 0; i < MAX_SNAPSHOTS + 3; i++) {
      await maybeSnapshot('a', withName(`v${i}`), withName(`v${i + 1}`), (i + 1) * SNAPSHOT_MIN_GAP_MS)
    }
    const snaps = await readSnapshots('a')
    expect(snaps).toHaveLength(MAX_SNAPSHOTS)
    expect(snaps.at(-1)?.data.personalInfo.fullName).toBe(`v${MAX_SNAPSHOTS + 2}`)
  })

  it('does not lose a version when saves arrive back to back', async () => {
    const first = maybeSnapshot('a', withName('v1'), withName('v2'), SNAPSHOT_MIN_GAP_MS)
    const second = maybeSnapshot('b', withName('w1'), withName('w2'), SNAPSHOT_MIN_GAP_MS)
    expect(await Promise.all([first, second])).toEqual([true, true])
    expect(await readSnapshots('a')).toHaveLength(1)
    expect(await readSnapshots('b')).toHaveLength(1)
  })
})

describe('the old localStorage history', () => {
  const legacy = (docId: string, snaps: Snapshot[]) => localStorage.setItem(`cvify-history-${docId}`, JSON.stringify(snaps))

  it('is moved into IndexedDB the first time it is read, and the old key goes away', async () => {
    legacy('a', [{ at: 1000, data: withName('Antiguo') }])
    const snaps = await readSnapshots('a')
    expect(snaps.map((s) => s.data.personalInfo.fullName)).toEqual(['Antiguo'])
    expect(snaps[0].photoKept).toBeUndefined()
    expect(localStorage.getItem('cvify-history-a')).toBeNull()
    reload()
    expect(await readSnapshots('a')).toHaveLength(1)
  })

  it('is merged in order with the versions taken since', async () => {
    legacy('a', [{ at: 1000, data: withName('v1') }])
    await maybeSnapshot('a', withName('v2'), withName('v3'), 1000 + SNAPSHOT_MIN_GAP_MS)
    expect((await readSnapshots('a')).map((s) => s.data.personalInfo.fullName)).toEqual(['v1', 'v2'])
  })

  it('is still used when IndexedDB is unavailable, without photos and with fewer versions', async () => {
    const original = globalThis.indexedDB
    ;(globalThis as { indexedDB?: unknown }).indexedDB = undefined
    reload()
    try {
      for (let i = 0; i < MAX_FALLBACK_SNAPSHOTS + 2; i++) {
        await maybeSnapshot('a', withName(`v${i}`, 'data:photo'), withName(`v${i + 1}`), (i + 1) * SNAPSHOT_MIN_GAP_MS)
      }
      const snaps = await readSnapshots('a')
      expect(snaps).toHaveLength(MAX_FALLBACK_SNAPSHOTS)
      expect(snaps.every((s) => s.data.personalInfo.photo === null)).toBe(true)
    } finally {
      ;(globalThis as { indexedDB?: unknown }).indexedDB = original
    }
  })
})

describe('clearSnapshots', () => {
  it('forgets a deleted document, wherever its history was', async () => {
    await maybeSnapshot('a', withName('v1'), withName('v2'), 1000)
    localStorage.setItem('cvify-history-a', '[]')
    await clearSnapshots('a')
    expect(await readSnapshots('a')).toEqual([])
    expect(localStorage.getItem('cvify-history-a')).toBeNull()
    // and a new version can be taken right away
    expect(await maybeSnapshot('a', withName('v2'), withName('v3'), 1001)).toBe(true)
  })
})

describe('withPhotoFrom', () => {
  it('restores the version with its own photo when it was kept', () => {
    const restored = withPhotoFrom({ at: 1, data: withName('Old', 'data:old'), photoKept: true }, withName('New', 'data:live'))
    expect(restored.personalInfo).toMatchObject({ fullName: 'Old', photo: 'data:old' })
  })

  it('keeps the current photo for an old version saved without one', () => {
    const restored = withPhotoFrom({ at: 1, data: withName('Old') }, withName('New', 'data:live'))
    expect(restored.personalInfo).toMatchObject({ fullName: 'Old', photo: 'data:live' })
  })
})
