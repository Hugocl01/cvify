'use client'

import { useMemo } from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { History, RotateCcw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { readSnapshots, withPhotoFrom, type Snapshot } from '@/lib/version-history'
import type { ResumeData } from '@/types/resume'
import type { CoverLetterData } from '@/types/cover-letter'

type DocData = ResumeData | CoverLetterData

interface HistoryDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  docId: string
  currentData: DocData
  /** Called with the snapshot's data (current photo already put back). Goes through the editor's undo history. */
  onRestore: (data: DocData) => void
}

function relativeTime(at: number, locale: string) {
  const diffMin = Math.round((at - Date.now()) / 60000)
  const rtf = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' })
  if (Math.abs(diffMin) < 60) return rtf.format(diffMin, 'minute')
  const diffH = Math.round(diffMin / 60)
  if (Math.abs(diffH) < 24) return rtf.format(diffH, 'hour')
  return rtf.format(Math.round(diffH / 24), 'day')
}

export function HistoryDialog({ open, onOpenChange, docId, currentData, onRestore }: HistoryDialogProps) {
  const t = useTranslations('editor.history')
  const locale = useLocale()
  // Reading on open (not on every render): localStorage is the source of truth and only changes on save.
  const snapshots = useMemo<Snapshot[]>(() => (open ? readSnapshots(docId).reverse() : []), [open, docId])

  const describe = (data: DocData) =>
    'experiences' in data
      ? t('summaryResume', { experiences: data.experiences.length, skills: data.skills.length })
      : t('summaryLetter', { paragraphs: data.bodyParagraphs.length })

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <History className="size-4" />
            {t('title')}
          </DialogTitle>
          <DialogDescription>{t('description')}</DialogDescription>
        </DialogHeader>

        {snapshots.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted-foreground">{t('empty')}</p>
        ) : (
          <ul className="-mx-1 max-h-80 space-y-1 overflow-y-auto px-1" tabIndex={0} aria-label={t('title')}>
            {snapshots.map((snap) => (
              <li key={snap.at} className="flex items-center justify-between gap-3 rounded-lg border bg-card px-3.5 py-2.5">
                <div className="min-w-0">
                  <p className="text-[13px] font-medium">{relativeTime(snap.at, locale)}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {new Date(snap.at).toLocaleString(locale, { dateStyle: 'medium', timeStyle: 'short' })} · {describe(snap.data)}
                  </p>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    onRestore(withPhotoFrom(snap.data, currentData))
                    onOpenChange(false)
                  }}
                >
                  <RotateCcw />
                  {t('restore')}
                </Button>
              </li>
            ))}
          </ul>
        )}
        <p className="text-xs text-muted-foreground">{t('undoHint')}</p>
      </DialogContent>
    </Dialog>
  )
}
