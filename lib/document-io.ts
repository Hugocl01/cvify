const MIME = 'application/json'

/** Lowercases and strips combining diacritics (e.g. the accent on "e" -> "e"). */
export function stripDiacritics(value: string): string {
  return value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
}

/** Diacritics-stripping, filesystem-safe slug for a downloaded file name. */
export function slugifyFileName(name: string, fallback: string): string {
  const base = stripDiacritics(name.trim())
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
  return base || fallback
}

/** Triggers a browser download of `blob` named `filename`. */
export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}

/** Triggers a browser download of `payload` as a `.json` file named `filename`. */
export function downloadJson(payload: unknown, filename: string) {
  downloadBlob(new Blob([JSON.stringify(payload, null, 2)], { type: MIME }), filename)
}

/** Largest JSON import we'll read into memory. A real backup, even with several photos, is far below this. */
export const MAX_IMPORT_BYTES = 40 * 1024 * 1024

export type ImportErrorCode = 'invalidJson' | 'notACvifyExport' | 'incompleteOrDamaged' | 'tooLarge'

/**
 * Carries a code (not a message) so the catching component (which has
 * `useTranslations`) can map it to `t(\`io.${code}\`)` for display, in
 * whichever locale is active.
 */
export class ImportError extends Error {
  constructor(public code: ImportErrorCode) {
    super(code)
  }
}
