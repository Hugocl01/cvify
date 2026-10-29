import type { CoverLetterData, CoverLetterSettings } from '@/types/cover-letter'
import type { CoverLetterDocument } from '@/types/document'
import { normalizeCoverLetterData, normalizeCoverLetterSettings } from '@/lib/document-normalize'
import { slugifyFileName, downloadJson, ImportError } from '@/lib/document-io'
import type { ImportErrorCode } from '@/lib/document-io'
import { recordBackup } from '@/lib/backup-tracker'

export { ImportError }
export type { ImportErrorCode }

const FILE_VERSION = 1

export interface CoverLetterExportFile {
  app: 'cvify'
  kind: 'cover-letter'
  version: number
  name: string
  data: CoverLetterData
  settings: CoverLetterSettings
  exportedAt: string
}

/** Triggers a download of the cover letter as a .json file the user can re-import later. */
export function downloadCoverLetterAsJson(doc: Pick<CoverLetterDocument, 'name' | 'data' | 'settings'>) {
  const payload: CoverLetterExportFile = {
    app: 'cvify',
    kind: 'cover-letter',
    version: FILE_VERSION,
    name: doc.name,
    data: doc.data,
    settings: doc.settings,
    exportedAt: new Date().toISOString(),
  }
  downloadJson(payload, `${slugifyFileName(doc.name, 'cover-letter')}.cvify.json`)
  recordBackup()
}

/**
 * Parses a previously exported cover-letter file. Throws an `ImportError`
 * carrying a code (not a message) — the caller (a component with
 * `useTranslations`) maps the code to `t(\`io.${code}\`)` for display.
 */
export function parseImportedCoverLetter(raw: string): { name: string; data: CoverLetterData; settings: CoverLetterSettings } {
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    throw new ImportError('invalidJson')
  }

  const obj = parsed as Partial<CoverLetterExportFile>
  if (!obj || obj.app !== 'cvify' || obj.kind !== 'cover-letter' || !obj.data || !obj.settings) {
    throw new ImportError('notACvifyExport')
  }
  if (!Array.isArray(obj.data.bodyParagraphs) || !obj.data.personalInfo || !obj.data.recipient) {
    throw new ImportError('incompleteOrDamaged')
  }

  return {
    name: typeof obj.name === 'string' && obj.name.trim() ? obj.name.trim() : '',
    data: normalizeCoverLetterData(obj.data),
    settings: normalizeCoverLetterSettings(obj.settings),
  }
}
