'use client'

import { useState, useEffect, useCallback, useMemo, useRef, type SetStateAction } from 'react'
import { useTranslations } from 'next-intl'
import { toast } from 'sonner'
import type { ResumeData, ResumeSettings, TemplateType } from '@/types/resume'
import type { CoverLetterData, CoverLetterSettings } from '@/types/cover-letter'
import type { CvifyDocument, DocumentKind } from '@/types/document'
import {
  defaultResumeData,
  defaultResumeSettings,
  normalizeResumeData,
  normalizeResumeSettings,
  normalizeCoverLetterData,
  normalizeCoverLetterSettings,
  createBlankDocument,
  isUntouchedDocument,
} from '@/lib/document-normalize'
import { recordFirstSeen } from '@/lib/backup-tracker'
import { clearPendingDocument, loadDocuments, saveDocuments, savePendingDocument, takePendingDocument } from '@/lib/document-storage'
import { clearSnapshots, maybeSnapshot } from '@/lib/version-history'
import { applicationActions, getApplications } from '@/lib/applications-store'
import { addTombstone, readApplicationTombstones, readTombstones, writeApplicationTombstones, writeTombstones } from '@/lib/sync-storage'
import type { SyncState } from '@/lib/sync-merge'
import { mergeSyncStates } from '@/lib/sync-merge'
import { openTabChannel, type TabChannel } from '@/lib/tab-channel'
import { useApplications } from './use-applications'
import { useSync } from './use-sync'

const ACTIVE_ID_KEY = 'cvify-active-id'
// Pre-multi-CV storage keys, kept only to migrate existing users' single resume
const LEGACY_DATA_KEY = 'resume-builder-data'
const LEGACY_SETTINGS_KEY = 'resume-builder-settings'

// Undo/redo: how many edits back the history goes, and how long a pause
// between edits before the next one starts a new undo step instead of
// merging into the current one (so undo reverts "a burst of typing", not
// one keystroke at a time).
const MAX_HISTORY = 50
const HISTORY_COALESCE_MS = 800

/** One undo step: the document's content and design as they were. */
interface HistoryEntry {
  data: ResumeData | CoverLetterData
  settings: ResumeSettings | CoverLetterSettings
}

/** `error`: the last write failed (most likely storage full); the next successful one clears it. */
export type SaveStatus = 'idle' | 'saving' | 'saved' | 'error'

let storageWarningShown = false

/**
 * Folds the live (possibly not yet saved) edits of the active document into the list. Returns the same
 * array when nothing changed, so merely opening or switching a document doesn't touch `updatedAt`
 * or trigger a write.
 */
function mergeActive(
  docs: CvifyDocument[],
  activeId: string,
  data: ResumeData | CoverLetterData,
  settings: ResumeSettings | CoverLetterSettings,
): CvifyDocument[] {
  const before = docs.find((doc) => doc.id === activeId)
  if (!before || (before.data === data && before.settings === settings)) return docs
  void maybeSnapshot(activeId, before.data, data) // in the background: the save itself never waits on the history
  return docs.map((doc) => (doc.id === activeId ? ({ ...doc, data, settings, updatedAt: Date.now() } as CvifyDocument) : doc))
}

/**
 * Generic multi-document store: holds every saved resume AND cover letter in
 * one localStorage-backed array, keyed by `kind`. Kind-specific field editors
 * (see hooks/use-resume-editor.ts) build on top of `activeData`/`activeSettings`
 * without this layer knowing or caring about their shape.
 */
export function useDocumentStore({ enabled = true }: { enabled?: boolean } = {}) {
  const t = useTranslations('editor.builder')
  const [documents, setDocuments] = useState<CvifyDocument[]>([])
  const [activeId, setActiveId] = useState<string>('')
  const [activeData, setActiveData] = useState<ResumeData | CoverLetterData>(defaultResumeData)
  const [activeSettings, setActiveSettings] = useState<ResumeSettings | CoverLetterSettings>(defaultResumeSettings)
  const [isLoaded, setIsLoaded] = useState(false)
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('idle')
  const [lastSavedAt, setLastSavedAt] = useState<number | null>(null)

  // Undo/redo history for the active document: its content *and* its design (template, colour, fonts…), so
  // trying a template and pressing Ctrl+Z goes back like any other edit. The stacks themselves live in refs
  // (pushing to them shouldn't itself trigger a render), but `canUndo`/`canRedo` are real state — render must
  // never read a ref, so these are the only thing consumers (and the return value below) see.
  const activeDataRef = useRef(activeData)
  useEffect(() => {
    activeDataRef.current = activeData
  }, [activeData])
  const activeSettingsRef = useRef(activeSettings)
  useEffect(() => {
    activeSettingsRef.current = activeSettings
  }, [activeSettings])
  const undoStackRef = useRef<HistoryEntry[]>([])
  const redoStackRef = useRef<HistoryEntry[]>([])
  const lastSnapshotAt = useRef(0)
  const [canUndo, setCanUndo] = useState(false)
  const [canRedo, setCanRedo] = useState(false)

  const currentEntry = (): HistoryEntry => ({ data: activeDataRef.current, settings: activeSettingsRef.current })

  /**
   * Opens a new undo step unless the previous edit was moments ago. Coalescing by time alone (not by what kind of
   * edit it was) keeps a burst of typing — or a slider being dragged — as one step, and keeps actions that change
   * content and design together ("load the sample") as one step too.
   */
  const recordHistory = useCallback(() => {
    const now = Date.now()
    if (now - lastSnapshotAt.current > HISTORY_COALESCE_MS) {
      undoStackRef.current = [...undoStackRef.current, currentEntry()].slice(-MAX_HISTORY)
      redoStackRef.current = []
      setCanUndo(true)
      setCanRedo(false)
    }
    lastSnapshotAt.current = now
    setSaveStatus('saving')
  }, [])

  // Settings edits are saved by the same debounced effect as data, and undone with it.
  const setActiveSettingsWithHistory = useCallback((value: SetStateAction<ResumeSettings | CoverLetterSettings>) => {
    recordHistory()
    setActiveSettings(value)
  }, [recordHistory])

  const resetHistory = useCallback(() => {
    undoStackRef.current = []
    redoStackRef.current = []
    lastSnapshotAt.current = 0
    setCanUndo(false)
    setCanRedo(false)
  }, [])

  // Wraps setActiveData so structural edits (add/remove/duplicate/reorder)
  // and coalesced bursts of typing each become one undo step.
  const setActiveDataWithHistory = useCallback((updater: (prev: ResumeData | CoverLetterData) => ResumeData | CoverLetterData) => {
    recordHistory()
    setActiveData(updater)
  }, [recordHistory])

  /** Puts a history entry in place. The refs move with it, so a second press before the next render steps further back. */
  const applyEntry = (entry: HistoryEntry) => {
    activeDataRef.current = entry.data
    activeSettingsRef.current = entry.settings
    lastSnapshotAt.current = 0
    setSaveStatus('saving')
    setActiveData(entry.data)
    setActiveSettings(entry.settings)
  }

  const undo = useCallback(() => {
    const entry = undoStackRef.current.at(-1)
    if (!entry) return
    undoStackRef.current = undoStackRef.current.slice(0, -1)
    redoStackRef.current = [...redoStackRef.current, currentEntry()]
    applyEntry(entry)
    setCanUndo(undoStackRef.current.length > 0)
    setCanRedo(true)
  }, [])

  const redo = useCallback(() => {
    const entry = redoStackRef.current.at(-1)
    if (!entry) return
    redoStackRef.current = redoStackRef.current.slice(0, -1)
    undoStackRef.current = [...undoStackRef.current, currentEntry()]
    applyEntry(entry)
    setCanRedo(redoStackRef.current.length > 0)
    setCanUndo(true)
  }, [])

  // The Ctrl/Cmd+Z shortcuts are wired up by the editor (hooks/use-undo-shortcuts.ts), not here: this store
  // stays alive on every page that lists documents, where Ctrl+Z belongs to whatever field is being typed in.

  // Load documents on mount (IndexedDB, migrating from localStorage and from the old single-resume keys if needed).
  // Async on purpose: state is only set once the data has arrived.
  useEffect(() => {
    if (!enabled) return
    let cancelled = false

    const load = async () => {
      let loaded: CvifyDocument[] = []
      try {
        loaded = await loadDocuments()
      } catch (e) {
        console.error('Failed to load saved documents:', e)
      }

      if (loaded.length === 0) {
        const legacyData = localStorage.getItem(LEGACY_DATA_KEY)
        const legacySettings = localStorage.getItem(LEGACY_SETTINGS_KEY)
        // A damaged old key must not stop the load: an exception here would leave the editor on its loader for good.
        const parseLegacy = <T,>(raw: string | null, normalize: (value: unknown) => T, fallback: T): T => {
          if (!raw) return fallback
          try {
            return normalize(JSON.parse(raw))
          } catch (e) {
            console.error('Skipping unreadable legacy resume data:', e)
            return fallback
          }
        }
        if (legacyData || legacySettings) {
          loaded = [
            {
              kind: 'resume',
              id: crypto.randomUUID(),
              name: t('defaultDocumentName'),
              data: parseLegacy(legacyData, normalizeResumeData, defaultResumeData),
              settings: parseLegacy(legacySettings, normalizeResumeSettings, defaultResumeSettings),
              updatedAt: Date.now(),
            },
          ]
          localStorage.removeItem(LEGACY_DATA_KEY)
          localStorage.removeItem(LEGACY_SETTINGS_KEY)
        }
      }

      // A previous page may have been closed or reloaded before its last edits reached IndexedDB.
      const pending = takePendingDocument()
      if (pending) {
        const index = loaded.findIndex((doc) => doc.id === pending.id)
        if (index >= 0) loaded = loaded.map((doc, i) => (i === index ? pending : doc))
        else loaded = [...loaded, pending]
      }

      if (loaded.length === 0) loaded = [createBlankDocument('resume', t('defaultDocumentName'))]
      if (cancelled) return

      const savedActiveId = localStorage.getItem(ACTIVE_ID_KEY)
      const active = loaded.find((d) => d.id === savedActiveId) || loaded[0]

      localStorage.setItem(ACTIVE_ID_KEY, active.id)
      setDocuments(loaded)
      setActiveId(active.id)
      setActiveData(active.data)
      setActiveSettings(active.settings)
      recordFirstSeen()
      setIsLoaded(true)
    }

    void load()
    return () => {
      cancelled = true
    }
    // Runs once, when the store is switched on: re-running on every locale change (which changes `t`'s
    // reference) would reset the active document selection.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled])

  // Save the active document's data/settings, debounced so fast typing doesn't write on every keystroke
  const saveTimeout = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(() => {
    if (!isLoaded || !activeId) return
    if (saveTimeout.current) clearTimeout(saveTimeout.current)
    saveTimeout.current = setTimeout(() => {
      setDocuments((prev) => mergeActive(prev, activeId, activeData, activeSettings))
    }, 400)
    return () => {
      if (saveTimeout.current) clearTimeout(saveTimeout.current)
    }
  }, [activeData, activeSettings, isLoaded, activeId])

  // Persist whenever the document list changes (debounced a touch so a burst of changes becomes one write).
  // The translator lives in a ref so a language switch doesn't count as a change worth saving.
  const channelRef = useRef<TabChannel | null>(null)
  const tRef = useRef(t)
  useEffect(() => {
    tRef.current = t
  }, [t])
  useEffect(() => {
    if (!isLoaded) return
    const timer = setTimeout(() => {
      saveDocuments(documents)
        .then(() => {
          clearPendingDocument()
          storageWarningShown = false
          setSaveStatus('saved')
          setLastSavedAt(Date.now())
          channelRef.current?.notify()
        })
        .catch((e) => {
          // Most likely a quota error (disk full / blocked storage). Warn once so the user knows edits aren't saving.
          console.error('Failed to save documents:', e)
          setSaveStatus('error')
          if (!storageWarningShown) {
            storageWarningShown = true
            toast.error(tRef.current('storageFullTitle'), { description: tRef.current('storageFullDescription'), duration: 10000 })
          }
        })
    }, 150)
    return () => clearTimeout(timer)
  }, [documents, isLoaded])

  // Closing the tab shouldn't lose the last moments of typing: write everything, including edits
  // still waiting on the debounce above.
  const liveRef = useRef({ documents, activeId, activeData, activeSettings, isLoaded })
  useEffect(() => {
    liveRef.current = { documents, activeId, activeData, activeSettings, isLoaded }
  }, [documents, activeId, activeData, activeSettings, isLoaded])
  useEffect(() => {
    const flush = () => {
      const live = liveRef.current
      if (!live.isLoaded) return
      const merged = mergeActive(live.documents, live.activeId, live.activeData, live.activeSettings)
      void saveDocuments(merged).catch(() => {})
      // The IndexedDB write can be cut off when the page is torn down; this synchronous copy can't be.
      const active = merged.find((doc) => doc.id === live.activeId)
      if (active) savePendingDocument(active)
    }
    // `hidden` fires while the page is still alive (switching tabs, mobile app switch), pagehide on the way out.
    const onVisibility = () => document.visibilityState === 'hidden' && flush()
    window.addEventListener('pagehide', flush)
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      window.removeEventListener('pagehide', flush)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [])

  // Writes any pending edits for the active document immediately, used before switching away from it
  const flushActiveDocument = useCallback(() => {
    if (saveTimeout.current) {
      clearTimeout(saveTimeout.current)
      saveTimeout.current = null
    }
    setDocuments((prev) => mergeActive(prev, activeId, activeData, activeSettings))
  }, [activeId, activeData, activeSettings])

  const switchDocument = useCallback((id: string) => {
    if (id === activeId) return
    flushActiveDocument()
    const doc = documents.find((d) => d.id === id)
    if (!doc) return
    setActiveId(id)
    localStorage.setItem(ACTIVE_ID_KEY, id)
    setActiveData(doc.data)
    setActiveSettings(doc.settings)
    resetHistory()
  }, [activeId, documents, flushActiveDocument, resetHistory])

  const activateNewDocument = useCallback((doc: CvifyDocument) => {
    setDocuments((prev) => {
      const next = [...prev, doc]
      return next
    })
    setActiveId(doc.id)
    localStorage.setItem(ACTIVE_ID_KEY, doc.id)
    setActiveData(doc.data)
    setActiveSettings(doc.settings)
    resetHistory()
  }, [resetHistory])

  const createResumeDocument = useCallback((templateId?: TemplateType) => {
    flushActiveDocument()
    const resumeCount = documents.filter((d) => d.kind === 'resume').length
    const doc = createBlankDocument('resume', t('newDocumentName', { index: resumeCount + 1 }))
    if (templateId && doc.kind === 'resume') doc.settings = { ...doc.settings, template: templateId }
    activateNewDocument(doc)
  }, [documents, flushActiveDocument, activateNewDocument, t])

  const createCoverLetterDocument = useCallback((templateId?: TemplateType) => {
    flushActiveDocument()
    const letterCount = documents.filter((d) => d.kind === 'cover-letter').length
    const doc = createBlankDocument('cover-letter', t('newCoverLetterName', { index: letterCount + 1 }))
    if (templateId && doc.kind === 'cover-letter') doc.settings = { ...doc.settings, template: templateId }
    activateNewDocument(doc)
  }, [documents, flushActiveDocument, activateNewDocument, t])

  // Adds an imported document as a new one and switches to it
  const importDocument = useCallback((payload: { kind?: DocumentKind; name: string; data: any; settings: any }) => {
    flushActiveDocument()
    const kind: DocumentKind = payload.kind === 'cover-letter' ? 'cover-letter' : 'resume'
    const newDoc: CvifyDocument =
      kind === 'cover-letter'
        ? {
            kind,
            id: crypto.randomUUID(),
            name: payload.name,
            data: normalizeCoverLetterData(payload.data),
            settings: normalizeCoverLetterSettings(payload.settings),
            updatedAt: Date.now(),
          }
        : {
            kind,
            id: crypto.randomUUID(),
            name: payload.name,
            data: normalizeResumeData(payload.data),
            settings: normalizeResumeSettings(payload.settings),
            updatedAt: Date.now(),
          }
    activateNewDocument(newDoc)
  }, [flushActiveDocument, activateNewDocument])

  // Adds documents from a full backup as new ones (fresh ids, so nothing is overwritten); keeps the active one.
  const importDocuments = useCallback((docs: CvifyDocument[]) => {
    flushActiveDocument()
    const added = docs.map((doc) => ({ ...doc, id: crypto.randomUUID(), updatedAt: Date.now() }) as CvifyDocument)
    setDocuments((prev) => {
      const next = [...prev, ...added]
      return next
    })
  }, [flushActiveDocument])

  const duplicateDocument = useCallback((id: string) => {
    flushActiveDocument()
    const source = documents.find((d) => d.id === id)
    if (!source) return
    // `documents` only reflects the active document's latest edits once the
    // debounced save (or the flush above) has actually landed, which happens
    // on a later render — reading it here can still be stale. `activeData`/
    // `activeSettings` are the live, always-current state for the active
    // document, so use those directly instead of the (possibly stale) array
    // entry when duplicating the document that's currently being edited.
    const copy = {
      ...source,
      ...(id === activeId ? { data: activeData, settings: activeSettings } : {}),
      id: crypto.randomUUID(),
      name: `${source.name} ${t('copySuffix')}`,
      updatedAt: Date.now(),
    } as CvifyDocument
    activateNewDocument(copy)
  }, [documents, activeId, activeData, activeSettings, flushActiveDocument, activateNewDocument, t])

  const renameDocument = useCallback((id: string, name: string) => {
    setDocuments((prev) => {
      // Counts as an edit, so another device picks the new name up when it syncs.
      return prev.map((doc) => (doc.id === id ? { ...doc, name, updatedAt: Date.now() } : doc))
    })
  }, [])

  const deleteDocument = useCallback((id: string) => {
    clearSnapshots(id)
    addTombstone(id) // remembered so that syncing doesn't bring the document back from another device
    const live = liveRef.current
    const remaining = live.documents.filter((doc) => doc.id !== id)
    const next = remaining.length > 0 ? remaining : [createBlankDocument('resume', t('defaultDocumentName'))]
    setDocuments(next)
    if (id === live.activeId) {
      const nextActive = next[0]
      setActiveId(nextActive.id)
      localStorage.setItem(ACTIVE_ID_KEY, nextActive.id)
      setActiveData(nextActive.data)
      setActiveSettings(nextActive.settings)
      resetHistory()
    }
  }, [t, resetHistory])

  /** The documents as they are right now: the open one with its unsaved edits, without touching version history the way a save does. */
  const liveState = (options: { leaveOutStarter: boolean; withApplications: boolean }) => {
    const live = liveRef.current
    const docs = live.documents.map((doc) =>
      doc.id === live.activeId && (doc.data !== live.activeData || doc.settings !== live.activeSettings)
        ? ({ ...doc, data: live.activeData, settings: live.activeSettings, updatedAt: Date.now() } as CvifyDocument)
        : doc,
    )
    // A browser's one untouched starter document isn't worth syncing: it would just appear, empty, on every other device.
    const starter = options.leaveOutStarter && docs.length === 1 && isUntouchedDocument(docs[0]) ? docs[0].id : null
    const shared = starter ? [] : docs
    const state: SyncState = { documents: shared, tombstones: readTombstones() }
    if (options.withApplications) {
      state.applications = getApplications()
      state.applicationTombstones = readApplicationTombstones()
    }
    return { state, local: { data: live.activeData, activeId: live.activeId, starter } }
  }

  type LiveLocal = ReturnType<typeof liveState>['local']

  /** Puts documents that arrived from another device or tab in place, keeping what the user is typing. */
  const applyMerged = (merged: SyncState, local: LiveLocal) => {
    writeTombstones(merged.tombstones)
    if (merged.applications) {
      writeApplicationTombstones(merged.applicationTombstones ?? {})
      applicationActions.replace(merged.applications)
    }
    // Other documents arrived: the untouched starter makes way for them.
    const arrived = merged.documents.length > 0 ? merged.documents : local.starter ? liveRef.current.documents : []
    const next = arrived.length > 0 ? arrived : [createBlankDocument('resume', tRef.current('defaultDocumentName'))]
    const active = next.find((doc) => doc.id === local.activeId)
    if (!active) {
      // The open document was deleted elsewhere.
      setActiveId(next[0].id)
      localStorage.setItem(ACTIVE_ID_KEY, next[0].id)
      setActiveData(next[0].data)
      setActiveSettings(next[0].settings)
      resetHistory()
    } else if (active.data !== local.data && activeDataRef.current === local.data) {
      // It was edited last elsewhere and nothing was typed here in the meantime. (If something was, the
      // newer local edit stands and the next round carries it out.)
      setActiveData(active.data)
      setActiveSettings(active.settings)
      resetHistory()
    }
    setDocuments(next)
  }

  // Multi-device sync (does nothing until the user turns it on from the dashboard).
  const { applications } = useApplications()
  const syncToken = useMemo(() => ({ documents, applications }), [documents, applications])
  const sync = useSync(isLoaded, syncToken, {
    getLocal: () => liveState({ leaveOutStarter: true, withApplications: true }),
    apply: applyMerged,
  })

  // Other tabs of this browser: when one saves, fold what it wrote into this tab's list, so that this tab
  // never works from — and later writes back — a list that is missing the other's documents.
  const reconcile = async () => {
    if (!liveRef.current.isLoaded) return
    let stored: CvifyDocument[]
    try {
      stored = await loadDocuments()
    } catch {
      return
    }
    const { state, local } = liveState({ leaveOutStarter: false, withApplications: false })
    const { state: merged, changesLocal } = mergeSyncStates(state, { documents: stored, tombstones: state.tombstones })
    if (changesLocal) applyMerged(merged, local)
  }
  const reconcileRef = useRef(reconcile)
  useEffect(() => {
    reconcileRef.current = reconcile
  })
  useEffect(() => {
    if (!isLoaded) return
    const channel = openTabChannel(() => void reconcileRef.current())
    channelRef.current = channel
    const onVisible = () => document.visibilityState === 'visible' && void reconcileRef.current()
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      document.removeEventListener('visibilitychange', onVisible)
      channel.close()
      channelRef.current = null
    }
  }, [isLoaded])

  return {
    sync,
    documents,
    activeId,
    activeDocument: documents.find((d) => d.id === activeId),
    activeData,
    activeSettings,
    setActiveData: setActiveDataWithHistory,
    setActiveSettings: setActiveSettingsWithHistory,
    isLoaded,
    saveStatus,
    lastSavedAt,
    switchDocument,
    createResumeDocument,
    createCoverLetterDocument,
    importDocument,
    importDocuments,
    duplicateDocument,
    renameDocument,
    deleteDocument,
    undo,
    redo,
    canUndo,
    canRedo,
  }
}
