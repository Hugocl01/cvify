import type { ResumeData, ResumeSettings, ResumeDocument } from '@/types/resume'

const FILE_VERSION = 1
const MIME = 'application/json'

export interface ResumeExportFile {
  app: 'cvify'
  version: number
  name: string
  data: ResumeData
  settings: ResumeSettings
  exportedAt: string
}

function slugifyFileName(name: string): string {
  const base = name
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
  return base || 'cv'
}

/** Triggers a download of the document as a .json file the user can re-import later. */
export function downloadDocumentAsJson(doc: Pick<ResumeDocument, 'name' | 'data' | 'settings'>) {
  const payload: ResumeExportFile = {
    app: 'cvify',
    version: FILE_VERSION,
    name: doc.name,
    data: doc.data,
    settings: doc.settings,
    exportedAt: new Date().toISOString(),
  }
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: MIME })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `${slugifyFileName(doc.name)}.cvify.json`
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}

/**
 * Parses a previously exported file. Throws with a user-facing message when the
 * file isn't a CVify export or is structurally invalid.
 */
export function parseImportedResume(raw: string): { name: string; data: ResumeData; settings: ResumeSettings } {
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    throw new Error('El archivo no es un JSON válido.')
  }

  const obj = parsed as Partial<ResumeExportFile>
  if (!obj || obj.app !== 'cvify' || !obj.data || !obj.settings) {
    throw new Error('El archivo no parece un CV exportado desde CVify.')
  }
  if (!Array.isArray(obj.data.experiences) || !obj.data.personalInfo) {
    throw new Error('El archivo está incompleto o dañado.')
  }

  return {
    name: typeof obj.name === 'string' && obj.name.trim() ? obj.name.trim() : 'CV importado',
    data: obj.data,
    settings: obj.settings,
  }
}
