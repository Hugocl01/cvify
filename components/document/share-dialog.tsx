'use client'

import { useMemo, useState } from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { toast } from 'sonner'
import { Copy, Check, Share2, Mail } from 'lucide-react'
import { getPathname } from '@/i18n/routing'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Checkbox } from '@/components/ui/checkbox'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog'
import { buildShareFragment } from '@/lib/share-link'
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
}

/**
 * Builds a "share" link with no backend: the whole document, compressed,
 * lives after the `#` in the URL — a part browsers never send to a server —
 * so sharing a CV this way never uploads it anywhere. See lib/share-link.ts.
 */
export function ShareDialog({ open, onOpenChange, kind, data, settings, hasPhoto }: ShareDialogProps) {
  const t = useTranslations('share')
  const locale = useLocale()
  const [includePhoto, setIncludePhoto] = useState(false)
  const [copied, setCopied] = useState(false)

  const url = useMemo(() => {
    if (typeof window === 'undefined') return ''
    const fragment = buildShareFragment(kind, data, settings, includePhoto)
    const path = getPathname({ href: '/share', locale })
    return `${window.location.origin}${path}#${fragment}`
  }, [kind, data, settings, includePhoto, locale])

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

        <p className={`text-xs ${isLong ? 'text-warning' : 'text-muted-foreground'}`}>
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

      </DialogContent>
    </Dialog>
  )
}
