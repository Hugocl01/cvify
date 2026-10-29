const LAST_BACKUP_KEY = 'cvify-last-backup-at'
const FIRST_SEEN_KEY = 'cvify-first-seen-at'
const DAY_MS = 24 * 60 * 60 * 1000

function readTimestamp(key: string): number | null {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return null
    const n = Number(raw)
    return Number.isFinite(n) ? n : null
  } catch {
    return null
  }
}

/** Call whenever a document is exported as a re-importable .cvify.json — the only kind of export that's actually a backup (a PDF/Word file can't be re-imported). */
export function recordBackup() {
  try {
    localStorage.setItem(LAST_BACKUP_KEY, String(Date.now()))
  } catch {
    // Not critical — the download itself already succeeded.
  }
}

/** Call once when the app loads. A no-op after the first time, so this stays the actual first-use date. */
export function recordFirstSeen() {
  try {
    if (!localStorage.getItem(FIRST_SEEN_KEY)) localStorage.setItem(FIRST_SEEN_KEY, String(Date.now()))
  } catch {
    // Not critical.
  }
}

function daysSince(timestamp: number | null): number | null {
  if (timestamp === null) return null
  return Math.floor((Date.now() - timestamp) / DAY_MS)
}

/**
 * Whether it's worth nagging the user to export a backup, and how many days
 * the nag should quote — since everything lives only in this browser's
 * localStorage, "haven't backed up since I started using this" is exactly
 * as relevant as "haven't backed up in a while" when no backup exists yet.
 */
export function getBackupReminderDays(): number | null {
  const sinceBackup = daysSince(readTimestamp(LAST_BACKUP_KEY))
  if (sinceBackup !== null) return sinceBackup
  return daysSince(readTimestamp(FIRST_SEEN_KEY))
}
