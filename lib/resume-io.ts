import type { ResumeData, ResumeSettings } from '@/types/resume'
import type { ResumeDocument } from '@/types/document'
import { normalizeResumeData, normalizeResumeSettings } from '@/lib/document-normalize'
import { slugifyFileName, downloadJson, ImportError } from '@/lib/document-io'
import type { ImportErrorCode } from '@/lib/document-io'
import { recordBackup } from '@/lib/backup-tracker'
import { convertJsonResume, isJsonResume } from '@/lib/import-json-resume'
import type { ContentLanguage } from '@/types/resume'

export { ImportError }
export type { ImportErrorCode }

const FILE_VERSION = 1

export interface ResumeExportFile {
  app: 'cvify'
  kind: 'resume'
  version: number
  name: string
  data: ResumeData
  settings: ResumeSettings
  exportedAt: string
}

/** Triggers a download of the document as a .json file the user can re-import later. */
export function downloadDocumentAsJson(doc: Pick<ResumeDocument, 'name' | 'data' | 'settings'>) {
  const payload: ResumeExportFile = {
    app: 'cvify',
    kind: 'resume',
    version: FILE_VERSION,
    name: doc.name,
    data: doc.data,
    settings: doc.settings,
    exportedAt: new Date().toISOString(),
  }
  downloadJson(payload, `${slugifyFileName(doc.name, 'cv')}.cvify.json`)
  recordBackup()
}

/**
 * Parses a previously exported file. Throws an `ImportError` carrying a code
 * (not a message) when the file isn't a CVify export or is structurally
 * invalid — the caller (a component with `useTranslations`) maps the code to
 * `t(\`io.${code}\`)` for display.
 */
export function parseImportedResume(raw: string, language: ContentLanguage = 'es'): { name: string; data: ResumeData; settings: ResumeSettings } {
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    throw new ImportError('invalidJson')
  }

  // A JSON Resume file (the open interchange format other CV tools export) is converted instead.
  if (isJsonResume(parsed)) {
    const { name, data } = convertJsonResume(parsed, language)
    return { name, data, settings: { ...normalizeResumeSettings({}), contentLanguage: language } }
  }

  const obj = parsed as Partial<ResumeExportFile>
  // `kind` is absent in files exported before cover letters existed — those were always resumes.
  if (!obj || obj.app !== 'cvify' || (obj.kind && obj.kind !== 'resume') || !obj.data || !obj.settings) {
    throw new ImportError('notACvifyExport')
  }
  if (!Array.isArray(obj.data.experiences) || !obj.data.personalInfo) {
    throw new ImportError('incompleteOrDamaged')
  }

  // Beyond the coarse checks above, trust `normalizeResumeData`/`normalizeResumeSettings`
  // (the same functions every document goes through on load) to fill in any
  // missing/malformed nested field with a safe default, rather than passing an
  // arbitrary hand-edited or third-party file's shape straight through to the
  // rest of the app.
  return {
    name: typeof obj.name === 'string' && obj.name.trim() ? obj.name.trim() : '',
    data: normalizeResumeData(obj.data),
    settings: normalizeResumeSettings(obj.settings),
  }
}
