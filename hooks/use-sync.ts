'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import type { SyncFailureCode } from '@/lib/sync-client'
import type { SyncState } from '@/lib/sync-merge'
import { readLastSync, readSyncCode, writeLastSync, writeSyncCode } from '@/lib/sync-storage'

// The sync machinery (crypto, merge, compression) is only fetched once sync is actually in use, so the pages of people
// who never turn it on don't carry it.
const loadClient = () => Promise.all([import('@/lib/sync-client'), import('@/lib/sync-crypto')])
const failureCode = (error: unknown): SyncFailureCode => ((error as { code?: SyncFailureCode })?.code && typeof (error as { code?: unknown }).code === 'string' ? (error as { code: SyncFailureCode }).code : 'server')

export type SyncStatus = 'idle' | 'syncing' | 'synced' | 'error'

/** After the last edit, how long to wait before uploading (a burst of typing becomes one upload). */
const UPLOAD_DELAY_MS = 6_000
/** How often another device's changes are looked for while this page is open and visible. */
const POLL_MS = 90_000
/** Switching back to the tab or regaining the connection syncs, but not more often than this. */
const MIN_GAP_MS = 20_000

export interface SyncSource<Local> {
  /** The documents as they are right now, with whatever the caller needs to recognise that they changed meanwhile. */
  getLocal: () => { state: SyncState; local: Local }
  /** Puts the merged result in place. Called only when it differs from what this device had. */
  apply: (merged: SyncState, local: Local) => void
}

/**
 * Multi-device sync for the document store: keeps the sync code, runs rounds (on start, after edits, on focus, on a
 * timer) and reports how it is going. Does nothing until the user turns it on.
 */
export function useSync<Local>(ready: boolean, changeToken: unknown, source: SyncSource<Local>) {
  const [code, setCode] = useState<string | null>(null)
  const [status, setStatus] = useState<SyncStatus>('idle')
  const [error, setError] = useState<SyncFailureCode | null>(null)
  const [lastSyncedAt, setLastSyncedAt] = useState<number | null>(null)
  /** How full the sync space is (0–1), known after an upload. */
  const [usage, setUsage] = useState<number | null>(null)
  /** Server clock minus this device's, in ms, when the server reported it. */
  const [clockSkewMs, setClockSkewMs] = useState<number | null>(null)

  const sourceRef = useRef(source)
  useEffect(() => {
    sourceRef.current = source
  })
  const codeRef = useRef<string | null>(null)
  const running = useRef(false)
  const rerun = useRef(false)
  const lastRun = useRef(0)
  const runRef = useRef<() => Promise<void>>(async () => {})
  const inflight = useRef<Promise<void>>(Promise.resolve())
  const started = useRef(false)

  // What this browser remembers. Read after mount (not while rendering) so the server's render and the first client render agree.
  useEffect(() => {
    let cancelled = false
    void Promise.resolve().then(() => {
      if (cancelled) return
      const saved = readSyncCode()
      codeRef.current = saved
      setCode(saved)
      setLastSyncedAt(readLastSync())
    })
    return () => {
      cancelled = true
    }
  }, [])

  /** One round with `secret`; throws on failure after recording it. Rounds never overlap: a request during one queues the next. */
  const round = useCallback(async (secret: Uint8Array, mode: 'sync' | 'create' | 'join', snapshot: { state: SyncState; local: Local }) => {
    const { state, local } = snapshot
    const [{ syncState }] = await loadClient()
    const result = await syncState(secret, state, { mustExist: mode === 'join', create: mode === 'create' })
    if (result.changedLocal) sourceRef.current.apply(result.state, local)
    if (result.usage !== undefined) setUsage(result.usage)
    if (result.clockSkewMs !== undefined) setClockSkewMs(result.clockSkewMs)
    const at = Date.now()
    writeLastSync(at)
    setLastSyncedAt(at)
  }, [])

  const run = useCallback((): Promise<void> => {
    const saved = codeRef.current
    if (!saved) return Promise.resolve()
    if (running.current) {
      rerun.current = true
      return inflight.current
    }
    running.current = true
    lastRun.current = Date.now()
    setStatus('syncing')
    // What "this device has" is fixed now, before anything is awaited: edits made while the round is in flight are newer than it.
    const snapshot = sourceRef.current.getLocal()
    inflight.current = (async () => {
      try {
        const [, { parseSyncCode }] = await loadClient()
        const secret = parseSyncCode(saved)
        if (!secret) throw Object.assign(new Error('invalidCode'), { code: 'invalidCode' })
        await round(secret, 'sync', snapshot)
        setStatus('synced')
        setError(null)
      } catch (e) {
        setStatus('error')
        setError(failureCode(e))
      } finally {
        running.current = false
      }
      // Something asked for a round while this one ran: do another, and let the caller wait for that too.
      if (rerun.current) {
        rerun.current = false
        await runRef.current()
      }
    })()
    return inflight.current
  }, [round])
  useEffect(() => {
    runRef.current = run
  }, [run])

  // When the page opens. (Not again when sync is switched on from here: that already did its first round.)
  useEffect(() => {
    if (!ready || !code || started.current) return
    started.current = true
    void run()
  }, [ready, code, run])

  // A while after the documents change.
  const firstToken = useRef(true)
  useEffect(() => {
    if (firstToken.current) {
      firstToken.current = false
      return
    }
    if (!ready || !codeRef.current) return
    const timer = setTimeout(() => void run(), UPLOAD_DELAY_MS)
    return () => clearTimeout(timer)
  }, [changeToken, ready, run])

  // Coming back to the tab, coming back online, and a slow poll for changes made on other devices.
  useEffect(() => {
    if (!ready || !code) return
    const soon = () => {
      if (Date.now() - lastRun.current > MIN_GAP_MS) void run()
    }
    const onVisible = () => document.visibilityState === 'visible' && soon()
    document.addEventListener('visibilitychange', onVisible)
    window.addEventListener('online', soon)
    const timer = setInterval(() => document.visibilityState === 'visible' && void run(), POLL_MS)
    return () => {
      document.removeEventListener('visibilitychange', onVisible)
      window.removeEventListener('online', soon)
      clearInterval(timer)
    }
  }, [ready, code, run])

  const start = useCallback(
    async (next: string, mode: 'create' | 'join') => {
      const snapshot = sourceRef.current.getLocal()
      const [{ SyncError }, { parseSyncCode }] = await loadClient()
      const secret = parseSyncCode(next)
      if (!secret) throw new SyncError('invalidCode')
      if (running.current) throw new SyncError('conflict')
      running.current = true
      setStatus('syncing')
      try {
        await round(secret, mode, snapshot)
      } catch (e) {
        setStatus(codeRef.current ? 'error' : 'idle')
        throw e
      } finally {
        running.current = false
      }
      codeRef.current = next
      started.current = true
      writeSyncCode(next)
      setCode(next)
      setStatus('synced')
      setError(null)
    },
    [round],
  )

  /** Starts a new group with this device's documents and returns its code, to be typed into the other devices. */
  const enable = useCallback(async () => {
    const [, { newSyncCode }] = await loadClient()
    const fresh = newSyncCode()
    await start(fresh, 'create')
    return fresh
  }, [start])

  /** Joins an existing group: merges what it holds with this device's documents. Fails for a code nobody uses. */
  const join = useCallback((input: string) => start(input, 'join'), [start])

  const disable = useCallback(async (options: { deleteRemote: boolean }) => {
    if (codeRef.current && options.deleteRemote) {
      const [{ deleteRemoteSync }, { parseSyncCode }] = await loadClient()
      const secret = parseSyncCode(codeRef.current)
      if (secret) await deleteRemoteSync(secret)
    }
    codeRef.current = null
    started.current = false
    writeSyncCode(null)
    writeLastSync(null)
    setCode(null)
    setLastSyncedAt(null)
    setUsage(null)
    setStatus('idle')
    setError(null)
  }, [])

  return { code, enabled: code !== null, status, error, lastSyncedAt, usage, clockSkewMs, enable, join, syncNow: run, disable }
}
