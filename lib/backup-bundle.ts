import { normalizeDocument } from '@/lib/document-normalize'
import { ImportError } from '@/lib/document-io'
import { normalizeApplications } from '@/lib/applications'
import type { CvifyDocument } from '@/types/document'
import type { JobApplication } from '@/types/application'

const BUNDLE_VERSION = 1

export interface BackupBundle {
  app: 'cvify'
  type: 'bundle'
  version: number
  exportedAt: string
  documents: CvifyDocument[]
  /** Added after the first release of the format; older backups simply don't have it. */
  applications?: JobApplication[]
}

export function buildBundle(documents: CvifyDocument[], applications: JobApplication[] = []): BackupBundle {
  return { app: 'cvify', type: 'bundle', version: BUNDLE_VERSION, exportedAt: new Date().toISOString(), documents, applications }
}

/**
 * Reads a full backup. Also accepts a single-document `.cvify.json` export (wrapping it as a
 * one-document bundle), so "Import" in the dashboard works for either kind of file.
 */
export function parseBundle(raw: string): CvifyDocument[] {
  return parseBundleFull(raw).documents
}

export function parseBundleFull(raw: string): { documents: CvifyDocument[]; applications: JobApplication[] } {
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    throw new ImportError('invalidJson')
  }
  const obj = parsed as Partial<BackupBundle> & { kind?: string; data?: unknown; settings?: unknown; name?: string }
  if (!obj || typeof obj !== 'object' || obj.app !== 'cvify') throw new ImportError('notACvifyExport')

  const rawDocs: unknown[] =
    obj.type === 'bundle' && Array.isArray(obj.documents)
      ? obj.documents
      : obj.data && obj.settings
        ? [{ ...obj, id: crypto.randomUUID() }]
        : []
  const applications = obj.type === 'bundle' ? normalizeApplications(obj.applications) : []
  if (rawDocs.length === 0 && applications.length === 0) throw new ImportError('incompleteOrDamaged')

  const docs: CvifyDocument[] = []
  for (const item of rawDocs) {
    try {
      const doc = normalizeDocument(item)
      if (doc) docs.push(doc)
    } catch {
      // One unreadable document shouldn't sink the whole backup.
    }
  }
  if (docs.length === 0 && applications.length === 0) throw new ImportError('incompleteOrDamaged')
  return { documents: docs, applications }
}
