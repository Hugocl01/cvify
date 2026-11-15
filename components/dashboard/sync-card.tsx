'use client'

import { useEffect, useState } from 'react'
import dynamic from 'next/dynamic'
import { useTranslations } from 'next-intl'
import { toast } from 'sonner'
import { Check, Copy, KeyRound, Link2, RefreshCw, Smartphone } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog'
import type { useDocumentStore } from '@/hooks/use-document-store'
import { fetchSyncStatus, SyncError, type SyncFailureCode } from '@/lib/sync-client'
import { SYNC_USAGE_WARNING } from '@/lib/sync-limits'

// The QR encoder is only needed once someone asks to see the code.
const SyncQr = dynamic(() => import('./sync-qr'), { ssr: false })

const LINK_HASH = /^#sync=([A-Za-z2-7-]+)$/
const SKEW_WARNING_MS = 2 * 60 * 1000

const ERROR_CODES: SyncFailureCode[] = ['invalidCode', 'notFound', 'disabled', 'tooLarge', 'rateLimited', 'forbidden', 'conflict', 'unreadable', 'network', 'server']

/** "hace 3 minutos" and the like. */
function ago(at: number, now: number): string {
  const seconds = Math.round((at - now) / 1000)
  if (Math.abs(seconds) < 45) return ''
  const formatter = new Intl.RelativeTimeFormat('es', { numeric: 'auto' })
  const minutes = Math.round(seconds / 60)
  if (Math.abs(minutes) < 60) return formatter.format(minutes, 'minute')
  const hours = Math.round(minutes / 60)
  return Math.abs(hours) < 48 ? formatter.format(hours, 'hour') : formatter.format(Math.round(hours / 24), 'day')
}

/** Turns multi-device sync on and off, and links another device with its code. Hidden when the server has no storage for it. */
export function SyncCard({ store }: { store: ReturnType<typeof useDocumentStore> }) {
  const t = useTranslations('dashboard.sync')
  const { sync } = store
  const [available, setAvailable] = useState(false)
  const [view, setView] = useState<'main' | 'join'>('main')
  const [showCode, setShowCode] = useState(false)
  const [joinInput, setJoinInput] = useState('')
  const [joinError, setJoinError] = useState<SyncFailureCode | null>(null)
  const [busy, setBusy] = useState(false)
  const [confirmOff, setConfirmOff] = useState(false)
  const [copied, setCopied] = useState<'code' | 'link' | null>(null)
  const [fromLink, setFromLink] = useState(false)
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    let cancelled = false
    void fetchSyncStatus().then((ok) => !cancelled && setAvailable(ok))
    return () => {
      cancelled = true
    }
  }, [])
  // Opened from a link or a QR code (…/dashboard#sync=CODE): offer to link this device, with the code filled in.
  // The fragment never reaches the server; it is removed from the address bar as soon as it has been read.
  useEffect(() => {
    const match = LINK_HASH.exec(window.location.hash)
    if (!match) return
    history.replaceState(null, '', window.location.pathname + window.location.search)
    void Promise.resolve().then(() => {
      setJoinInput(match[1])
      setFromLink(true)
      setView('join')
    })
  }, [])
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30_000)
    return () => clearInterval(timer)
  }, [])

  // Already syncing on this device: keep the card even if the server has gone away, so the error can be seen.
  if (!available && !sync.enabled) return null

  const reason = (code: SyncFailureCode | null) => t(`errors.${code && ERROR_CODES.includes(code) ? code : 'server'}`)
  const failure = (e: unknown): SyncFailureCode => (e instanceof SyncError ? e.code : 'server')

  const enable = async () => {
    setBusy(true)
    try {
      await sync.enable()
      setShowCode(true)
      toast.success(t('enabledToast'))
    } catch (e) {
      toast.error(t('statusError', { reason: reason(failure(e)) }))
    } finally {
      setBusy(false)
    }
  }

  const join = async () => {
    setBusy(true)
    setJoinError(null)
    try {
      await sync.join(joinInput)
      setView('main')
      setJoinInput('')
      toast.success(t('joinedToast'))
    } catch (e) {
      setJoinError(failure(e))
    } finally {
      setBusy(false)
    }
  }

  const disable = async (deleteRemote: boolean) => {
    setConfirmOff(false)
    await sync.disable({ deleteRemote })
    setShowCode(false)
    toast(t('disabledToast'))
  }

  const copy = async (what: 'code' | 'link') => {
    if (!sync.code) return
    const text = what === 'code' ? sync.code : `${window.location.origin}/dashboard#sync=${sync.code}`
    try {
      await navigator.clipboard.writeText(text)
      setCopied(what)
      toast.success(what === 'code' ? t('codeCopied') : t('linkCopied'))
      setTimeout(() => setCopied(null), 2000)
    } catch {
      // No clipboard permission: the code is on screen to copy by hand.
    }
  }

  const when = sync.lastSyncedAt ? ago(sync.lastSyncedAt, now) || t('justNow') : ''
  const statusText =
    sync.status === 'syncing'
      ? t('statusSyncing')
      : sync.status === 'error'
        ? t('statusError', { reason: reason(sync.error) })
        : sync.lastSyncedAt
          ? t('statusSynced', { when })
          : t('statusIdle')

  const usagePercent = sync.usage !== null ? Math.round(sync.usage * 100) : null
  const skewMinutes = sync.clockSkewMs !== null && Math.abs(sync.clockSkewMs) > SKEW_WARNING_MS ? Math.round(Math.abs(sync.clockSkewMs) / 60_000) : null
  // The server's clock is ahead of this device's when the skew is positive, so this device runs behind.
  const skewText = skewMinutes === null ? null : t(sync.clockSkewMs! > 0 ? 'skewBehind' : 'skewAhead', { minutes: skewMinutes })

  return (
    <section className="mt-6 rounded-2xl border bg-card p-6 shadow-[var(--shadow-lift)]" aria-labelledby="sync-title">
      <div className="flex flex-wrap items-start justify-between gap-6">
        <div className="max-w-md">
          <h2 id="sync-title" className="mb-1 flex items-center gap-2 text-[15px] font-medium tracking-tight">
            <Smartphone className="size-4 text-brand" strokeWidth={1.75} />
            {t('title')}
          </h2>
          <p className="text-[13px] leading-relaxed text-muted-foreground">{t('body')}</p>
        </div>

        {!sync.enabled && view === 'main' && (
          <div className="flex flex-wrap gap-2">
            <Button size="sm" onClick={enable} disabled={busy}>
              <RefreshCw />
              {t('enable')}
            </Button>
            <Button size="sm" variant="outline" onClick={() => setView('join')} disabled={busy}>
              <KeyRound />
              {t('haveCode')}
            </Button>
          </div>
        )}
      </div>

      {!sync.enabled && view === 'join' && (
        <form
          className="mt-5 border-t pt-5"
          onSubmit={(e) => {
            e.preventDefault()
            void join()
          }}
        >
          {fromLink && <p className="mb-3 text-[13px] text-muted-foreground">{t('joinFromLink')}</p>}
          <label htmlFor="sync-code-input" className="mb-1.5 block text-[13px] font-medium">
            {t('joinLabel')}
          </label>
          <div className="flex flex-wrap gap-2">
            <Input
              id="sync-code-input"
              value={joinInput}
              onChange={(e) => setJoinInput(e.target.value)}
              placeholder={t('joinPlaceholder')}
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              aria-invalid={joinError !== null}
              aria-describedby="sync-join-hint"
              className="max-w-md flex-1 font-mono text-[13px] tracking-wider"
            />
            <Button type="submit" size="sm" disabled={busy || joinInput.trim() === ''}>
              {t('joinSubmit')}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => {
                setView('main')
                setJoinError(null)
              }}
            >
              {t('cancel')}
            </Button>
          </div>
          <p id="sync-join-hint" className="mt-2 text-[12.5px] text-muted-foreground">
            {t('joinHint')}
          </p>
          {joinError && (
            <p role="alert" className="mt-2 text-[12.5px] text-destructive">
              {t('statusError', { reason: reason(joinError) })}
            </p>
          )}
        </form>
      )}

      {sync.enabled && (
        <div className="mt-5 border-t pt-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p role="status" className="flex items-center gap-2.5 text-[13px] text-muted-foreground">
              <span
                aria-hidden
                className={`size-2 rounded-full ${sync.status === 'error' ? 'bg-warning' : sync.status === 'syncing' ? 'animate-pulse bg-brand' : 'bg-success'}`}
              />
              {statusText}
            </p>
            <div className="flex flex-wrap gap-2">
              <Button size="sm" variant="outline" onClick={() => void sync.syncNow()} disabled={sync.status === 'syncing'}>
                <RefreshCw />
                {t('syncNow')}
              </Button>
              <Button size="sm" variant="outline" onClick={() => setShowCode((v) => !v)} aria-expanded={showCode}>
                <KeyRound />
                {showCode ? t('hideCode') : t('showCode')}
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setConfirmOff(true)}>
                {t('disable')}
              </Button>
            </div>
          </div>

          {usagePercent !== null && sync.usage! >= SYNC_USAGE_WARNING && (
            <p role="alert" className="mt-4 rounded-lg border border-warning/40 bg-warning/10 px-3 py-2 text-[12.5px] leading-relaxed">
              {t('usageWarning', { percent: usagePercent })}
            </p>
          )}
          {skewText && (
            <p role="alert" className="mt-4 rounded-lg border border-warning/40 bg-warning/10 px-3 py-2 text-[12.5px] leading-relaxed">
              {skewText}
            </p>
          )}

          {showCode && sync.code && (
            <div className="mt-4 flex flex-wrap items-start gap-5 rounded-xl bg-muted/50 p-4">
              <SyncQr value={`${window.location.origin}/dashboard#sync=${sync.code}`} label={t('qrLabel')} />
              <div className="min-w-0 flex-1">
                <p className="mb-2 text-[13px] font-medium">{t('codeTitle')}</p>
                <div className="flex flex-wrap items-center gap-2">
                  <code data-testid="sync-code" className="rounded-md border bg-background px-3 py-2 font-mono text-[14px] tracking-wider">
                    {sync.code}
                  </code>
                  <Button size="sm" variant="outline" onClick={() => void copy('code')}>
                    {copied === 'code' ? <Check /> : <Copy />}
                    {t('codeCopy')}
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => void copy('link')}>
                    {copied === 'link' ? <Check /> : <Link2 />}
                    {t('copyLink')}
                  </Button>
                </div>
                <p className="mt-3 max-w-xl text-[12.5px] leading-relaxed text-muted-foreground">{t('qrHint')}</p>
                <p className="mt-2 max-w-xl text-[12.5px] leading-relaxed text-muted-foreground">{t('codeWarning')}</p>
              </div>
            </div>
          )}
        </div>
      )}

      <AlertDialog open={confirmOff} onOpenChange={setConfirmOff}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('disableTitle')}</AlertDialogTitle>
            <AlertDialogDescription>{t('disableBody')}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('cancel')}</AlertDialogCancel>
            <Button variant="outline" onClick={() => void disable(false)}>
              {t('disableKeep')}
            </Button>
            <AlertDialogAction onClick={() => void disable(true)}>{t('disableDelete')}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  )
}
