import { describe, it, expect, beforeEach, vi } from 'vitest'
import { recordBackup, recordFirstSeen, getBackupReminderDays } from './backup-tracker'

// This suite's vitest environment is plain Node (see vitest.config.mts) — no
// DOM, so no global `localStorage`. A tiny in-memory stand-in is enough
// here: backup-tracker.ts only ever calls getItem/setItem/clear.
class MemoryStorage {
  private store = new Map<string, string>()
  getItem(key: string) {
    return this.store.has(key) ? this.store.get(key)! : null
  }
  setItem(key: string, value: string) {
    this.store.set(key, value)
  }
  clear() {
    this.store.clear()
  }
}

vi.stubGlobal('localStorage', new MemoryStorage())

describe('backup-tracker', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.useRealTimers()
  })

  it('returns null when neither a backup nor a first-seen date is recorded', () => {
    expect(getBackupReminderDays()).toBeNull()
  })

  it('falls back to days since first seen when no backup was ever made', () => {
    const fifteenDaysAgo = Date.now() - 15 * 24 * 60 * 60 * 1000
    localStorage.setItem('cvify-first-seen-at', String(fifteenDaysAgo))
    expect(getBackupReminderDays()).toBe(15)
  })

  it('prefers days since the last backup over first-seen once a backup exists', () => {
    localStorage.setItem('cvify-first-seen-at', String(Date.now() - 30 * 24 * 60 * 60 * 1000))
    recordBackup()
    expect(getBackupReminderDays()).toBe(0)
  })

  it('recordFirstSeen only sets the timestamp once', () => {
    const original = Date.now() - 10 * 24 * 60 * 60 * 1000
    localStorage.setItem('cvify-first-seen-at', String(original))
    recordFirstSeen()
    expect(localStorage.getItem('cvify-first-seen-at')).toBe(String(original))
  })
})
