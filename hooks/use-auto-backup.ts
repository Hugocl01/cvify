'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import {
  chooseBackupFile,
  disableBackupFile,
  readBackupFileState,
  resumeBackupFile,
  writeBackupFile,
  type BackupFileState,
} from '@/lib/backup-file'
import { buildBundle } from '@/lib/backup-bundle'
import { recordBackup } from '@/lib/backup-tracker'
import type { CvifyDocument } from '@/types/document'
import type { JobApplication } from '@/types/application'

const WRITE_DEBOUNCE_MS = 3000

/** Keeps a user-chosen file in sync with every saved document (see lib/backup-file.ts). */
export function useAutoBackup(documents: CvifyDocument[], applications: JobApplication[]) {
  const [state, setState] = useState<BackupFileState>({ status: 'off' })
  const [lastWriteAt, setLastWriteAt] = useState<number | null>(null)
  const latestRef = useRef({ documents, applications })

  useEffect(() => {
    latestRef.current = { documents, applications }
  }, [documents, applications])

  useEffect(() => {
    let cancelled = false
    readBackupFileState().then((next) => {
      if (!cancelled) setState(next)
    })
    return () => {
      cancelled = true
    }
  }, [])

  const write = useCallback(async () => {
    const ok = await writeBackupFile(JSON.stringify(buildBundle(latestRef.current.documents, latestRef.current.applications), null, 2))
    if (ok) {
      recordBackup()
      setLastWriteAt(Date.now())
    }
    return ok
  }, [])

  // Re-write (debounced) whenever the documents change while a backup file is active.
  const active = state.status === 'active'
  useEffect(() => {
    if (!active || documents.length === 0) return
    const timer = setTimeout(write, WRITE_DEBOUNCE_MS)
    return () => clearTimeout(timer)
  }, [active, documents, applications, write])

  const enable = useCallback(async () => {
    const name = await chooseBackupFile('cvify-backup.json')
    if (!name) return false
    setState({ status: 'active', fileName: name })
    await write()
    return true
  }, [write])

  const resume = useCallback(async () => {
    if (!(await resumeBackupFile())) return false
    setState(await readBackupFileState())
    await write()
    return true
  }, [write])

  const disable = useCallback(async () => {
    await disableBackupFile()
    setState({ status: 'off' })
  }, [])

  return { state, lastWriteAt, enable, resume, disable }
}
