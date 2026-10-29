'use client'

import { useEffect, useMemo, useState } from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { toast } from 'sonner'
import { Copy, Check, Share2, Mail, Link2, Loader2, ShieldCheck, Trash2 } from 'lucide-react'
import { getPathname } from '@/i18n/routing'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Checkbox } from '@/components/ui/checkbox'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog'
import { buildShareFragment } from '@/lib/share-link'
import {
  createShortLink,
  fetchShareStatus,
  forgetShortLink,
  readShortLinks,
  revokeShortLink,
  saveShortLink,
  ShortLinkFailure,
  type ShareStatus,
  type ShortLinkRecord,
} from '@/lib/short-links'
import { trackEvent } from '@/lib/analytics'
import type { ResumeData, ResumeSettings } from '@/types/resume'
import type { CoverLetterData, CoverLetterSettings } from '@/types/cover-letter'
import type { DocumentKind } from '@/types/document'

interface ShareDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  kind: DocumentKind
  data: ResumeData | CoverLetterData
  settings: ResumeSettings | CoverLetterSettings
  hasPhoto: boolean
  /** Used to list (and revoke) the short links made for this document. */
  documentId?: string
}

/**
 * Builds a "share" link with no backend: the whole document, compressed,
 * lives after the `#` in the URL — a part browsers never send to a server —
 * so sharing a CV this way never uploads it anywhere. See lib/share-link.ts.
 */
export function ShareDialog({ open, onOpenChange, kind, data, settings, hasPhoto, documentId = '' }: ShareDialogProps) {
  const t = useTranslations('share')
  const locale = useLocale()
  const [includePhoto, setIncludePhoto] = useState(false)
  const [copied, setCopied] = useState(false)
  const [shortStatus, setShortStatus] = useState<ShareStatus | null>(null)
  const [ttlDays, setTtlDays] = useState(30)
  const [creating, setCreating] = useState(false)
  const [shortLinks, setShortLinks] = useState<ShortLinkRecord[]>([])
  const [copiedShort, setCopiedShort] = useState<string | null>(null)

  // Short links exist only when the deployment has storage configured; ask once per opening.
  useEffect(() => {
    if (!open) return
    let cancelled = false
    fetchShareStatus().then((status) => {
      if (cancelled) return
      setShortStatus(status)
      if (status) setTtlDays(status.defaultTtlDays)
    })
    setTimeout(() => !cancelled && setShortLinks(readShortLinks().filter((l) => l.docId === documentId)), 0)
    return () => {
      cancelled = true
    }
  }, [open, documentId])

  const url = useMemo(() => {
    if (typeof window === 'undefined') return ''
    const fragment = buildShareFragment(kind, data, settings, includePhoto)
    const path = getPathname({ href: '/share', locale })
    return `${window.location.origin}${path}#${fragment}`
  }, [kind, data, settings, includePhoto, locale])

  const handleCreateShort = async () => {
    setCreating(true)
    try {
      const fragment = buildShareFragment(kind, data, settings, includePhoto)
      const created = await createShortLink({
        fragment,
        ttlDays,
        origin: window.location.origin,
        path: (id) => getPathname({ href: `/s/${id}`, locale }),
      })
      const record: ShortLinkRecord = { id: created.id, deleteToken: created.deleteToken, url: created.url, expiresAt: created.expiresAt, docId: documentId, createdAt: Date.now() }
      saveShortLink(record)
      setShortLinks((links) => [record, ...links])
      trackEvent('share_link_created', { kind })
      toast.success(t('shortReady'))
    } catch (e) {
      toast.error(t(`shortErrors.${e instanceof ShortLinkFailure ? e.code : 'server'}`))
    } finally {
      setCreating(false)
    }
  }

  const handleRevoke = async (link: ShortLinkRecord) => {
    if (await revokeShortLink(link.id, link.deleteToken)) {
      forgetShortLink(link.id)
      setShortLinks((links) => links.filter((l) => l.id !== link.id))
      toast.success(t('shortRevoked'))
    } else {
      toast.error(t('shortErrors.network'))
    }
  }

  const copyShort = async (link: ShortLinkRecord) => {
    try {
      await navigator.clipboard.writeText(link.url)
      setCopiedShort(link.id)
      toast.success(t('linkCopied'))
      setTimeout(() => setCopiedShort(null), 2000)
    } catch {
      toast.error(t('copyFailed'))
    }
  }

  const handleCopy = async () => {
    try {
      trackEvent('share_link_created', { kind })
      await navigator.clipboard.writeText(url)
      setCopied(true)
      toast.success(t('linkCopied'))
      setTimeout(() => setCopied(false), 2000)
    } catch {
      toast.error(t('copyFailed'))
    }
  }

  // Many chat apps and some email clients truncate or mangle very long URLs.
  const isLong = url.length > 2000
  const canNativeShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function'

  const handleNativeShare = async () => {
    try {
      await navigator.share({ title: 'CVify', url })
    } catch {
      // The user closed the share sheet: nothing to report.
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t('dialogTitle')}</DialogTitle>
          <DialogDescription>{t('dialogBody')}</DialogDescription>
        </DialogHeader>

        {hasPhoto && (
          <label className="flex items-start gap-2.5 text-sm cursor-pointer">
            <Checkbox checked={includePhoto} onCheckedChange={(checked) => setIncludePhoto(checked === true)} className="mt-0.5" />
            <span>
              {t('includePhoto')}
              <span className="block text-xs text-muted-foreground mt-0.5">{t('includePhotoHint')}</span>
            </span>
          </label>
        )}

        <div className="flex gap-2">
          <Input value={url} readOnly aria-label={t('linkField')} onFocus={(e) => e.currentTarget.select()} className="font-mono text-xs" />
          <Button type="button" size="icon" variant="outline" onClick={handleCopy} aria-label={t('copyLink')}>
            {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
          </Button>
        </div>

        <p className={`text-xs ${isLong ? 'text-amber-600 dark:text-amber-500' : 'text-muted-foreground'}`}>
          {t('linkLength', { count: url.length })} {isLong && t('linkLongHint')}
        </p>

        <div className="flex flex-wrap gap-2">
          {canNativeShare && (
            <Button type="button" size="sm" variant="outline" onClick={handleNativeShare}>
              <Share2 />
              {t('nativeShare')}
            </Button>
          )}
          <Button asChild size="sm" variant="outline">
            <a href={`mailto:?subject=${encodeURIComponent('CVify')}&body=${encodeURIComponent(url)}`}>
              <Mail />
              {t('sendByEmail')}
            </a>
          </Button>
        </div>

        {shortStatus && (
          <section className="space-y-3 rounded-xl border bg-muted/30 p-3.5" aria-labelledby="short-link-title">
            <div>
              <h3 id="short-link-title" className="flex items-center gap-1.5 text-[13px] font-medium">
                <ShieldCheck className="size-3.5 text-brand" />
                {t('shortTitle')}
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{t('shortBody')}</p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <label htmlFor="short-ttl" className="text-xs text-muted-foreground">{t('shortTtl')}</label>
              <select
                id="short-ttl"
                value={ttlDays}
                onChange={(e) => setTtlDays(Number(e.target.value))}
                className="h-8 rounded-md border bg-card px-2 text-xs"
              >
                {shortStatus.ttlDays.map((days) => (
                  <option key={days} value={days}>{t('shortTtlDays', { days })}</option>
                ))}
              </select>
              <Button type="button" size="sm" onClick={handleCreateShort} disabled={creating}>
                {creating ? <Loader2 className="animate-spin" /> : <Link2 />}
                {creating ? t('shortCreating') : t('shortCreate')}
              </Button>
            </div>

            {shortLinks.length > 0 && (
              <div>
                <p className="eyebrow mb-1.5">{t('shortYourLinks')}</p>
                <ul className="space-y-1.5">
                  {shortLinks.map((link) => (
                    <li key={link.id} className="flex items-center gap-2 rounded-lg border bg-card p-2">
                      <div className="min-w-0 flex-1">
                        <input readOnly value={link.url} aria-label={t('shortReady')} onFocus={(e) => e.currentTarget.select()} className="w-full truncate bg-transparent font-mono text-xs outline-none" />
                        <p className="text-[11px] text-muted-foreground">{t('shortExpires', { date: new Date(link.expiresAt).toLocaleDateString(locale, { day: 'numeric', month: 'short', year: 'numeric' }) })}</p>
                      </div>
                      <Button type="button" size="icon-sm" variant="outline" onClick={() => copyShort(link)} aria-label={t('copyLink')}>
                        {copiedShort === link.id ? <Check /> : <Copy />}
                      </Button>
                      <Button type="button" size="icon-sm" variant="ghost" onClick={() => handleRevoke(link)} aria-label={t('shortRevoke')} className="text-destructive hover:text-destructive">
                        <Trash2 />
                      </Button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>
        )}
      </DialogContent>
    </Dialog>
  )
}
