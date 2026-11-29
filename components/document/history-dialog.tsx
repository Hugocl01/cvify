'use client'

import { useEffect, useMemo, useState } from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { ArrowLeft, ArrowRight, ArrowUpDown, GitCompareArrows, History, Loader2, RotateCcw } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from '@/components/ui/select'
import { countChanges, diffDocuments, type DiffEntry, type FieldChange, type SectionDiff, type TextPart } from '@/lib/document-diff'
import { trackEvent } from '@/lib/analytics'
import { readSnapshots, withPhotoFrom, type Snapshot } from '@/lib/version-history'
import { cn } from '@/lib/utils'
import type { ResumeData } from '@/types/resume'
import type { CoverLetterData } from '@/types/cover-letter'

type DocData = ResumeData | CoverLetterData

/** Another document of the same kind the current one can be compared with (e.g. the base CV of an adapted copy). */
export interface ComparableDocument {
  id: string
  name: string
  data: DocData
}

interface HistoryDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  docId: string
  currentData: DocData
  /** Other documents of the same kind, offered as comparison bases next to the snapshots. */
  otherDocuments?: ComparableDocument[]
  /** Called with the version's data (with its own photo, or the current one for versions saved without it). Goes through the editor's undo history. */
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

const snapValue = (at: number) => `snap:${at}`
const docValue = (id: string) => `doc:${id}`

export function HistoryDialog({ open, onOpenChange, docId, currentData, otherDocuments = [], onRestore }: HistoryDialogProps) {
  const t = useTranslations('editor.history')
  const locale = useLocale()
  // Read on every opening (IndexedDB is the source of truth and only changes on save), newest first.
  const [loaded, setLoaded] = useState<{ docId: string; snapshots: Snapshot[] } | null>(null)
  useEffect(() => {
    if (!open) return
    let cancelled = false
    void readSnapshots(docId).then((list) => !cancelled && setLoaded({ docId, snapshots: [...list].reverse() }))
    return () => {
      cancelled = true
    }
  }, [open, docId])
  const isLoading = loaded?.docId !== docId
  const snapshots = useMemo(() => (loaded?.docId === docId ? loaded.snapshots : []), [loaded, docId])
  /** What the current document is being compared with (`snap:<at>` / `doc:<id>`), or null for the version list. */
  const [compareWith, setCompareWith] = useState<string | null>(null)

  // Every opening starts on the version list, freshly read.
  const [wasOpen, setWasOpen] = useState(open)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (!open) {
      setCompareWith(null)
      setLoaded(null)
    }
  }

  const baseSnapshot = snapshots.find((s) => snapValue(s.at) === compareWith)
  const baseDocument = otherDocuments.find((d) => docValue(d.id) === compareWith)
  const baseData = baseSnapshot?.data ?? baseDocument?.data
  // Versions from the old localStorage history were stored without the photo: comparing it would read as "removed".
  const comparePhoto = baseDocument !== undefined || baseSnapshot?.photoKept === true
  const diff = useMemo(() => (baseData ? diffDocuments(baseData, currentData, { photo: comparePhoto }) : []), [baseData, currentData, comparePhoto])

  const describe = (data: DocData) =>
    'experiences' in data
      ? t('summaryResume', { experiences: data.experiences.length, skills: data.skills.length })
      : t('summaryLetter', { paragraphs: data.bodyParagraphs.length })

  const formatDate = (at: number) => new Date(at).toLocaleString(locale, { dateStyle: 'medium', timeStyle: 'short' })

  const restore = (snap: Snapshot) => {
    onRestore(withPhotoFrom(snap, currentData))
    onOpenChange(false)
  }

  const comparing = compareWith !== null && baseData !== undefined

  const startComparing = (value: string) => {
    setCompareWith(value)
    trackEvent('versions_compared', { base: value.startsWith('doc:') ? 'document' : 'snapshot' })
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className={cn(comparing ? 'sm:max-w-2xl' : 'sm:max-w-lg')}>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {comparing ? <GitCompareArrows className="size-4" /> : <History className="size-4" />}
            {comparing ? t('compareTitle') : t('title')}
          </DialogTitle>
          <DialogDescription>{comparing ? t('compareDescription') : t('description')}</DialogDescription>
        </DialogHeader>

        {comparing ? (
          <ComparisonView
            value={compareWith}
            onValueChange={setCompareWith}
            snapshots={snapshots}
            otherDocuments={otherDocuments}
            diff={diff}
            formatDate={formatDate}
            relative={(at) => relativeTime(at, locale)}
            onBack={() => setCompareWith(null)}
            onRestore={baseSnapshot ? () => restore(baseSnapshot) : undefined}
          />
        ) : (
          <>
            {isLoading ? (
              <p className="flex items-center justify-center gap-2 py-8 text-sm text-muted-foreground" role="status">
                <Loader2 className="size-4 animate-spin" />
                {t('loading')}
              </p>
            ) : snapshots.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">{t('empty')}</p>
            ) : (
              <ul className="-mx-1 max-h-80 space-y-1 overflow-y-auto px-1" tabIndex={0} aria-label={t('title')}>
                {snapshots.map((snap) => (
                  <li key={snap.at} className="flex items-center justify-between gap-3 rounded-lg border bg-card px-3.5 py-2.5">
                    <div className="min-w-0">
                      <p className="text-[13px] font-medium">{relativeTime(snap.at, locale)}</p>
                      <p className="truncate text-xs text-muted-foreground">
                        {formatDate(snap.at)} · {describe(snap.data)}
                      </p>
                    </div>
                    <div className="flex shrink-0 gap-1.5">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => startComparing(snapValue(snap.at))}
                        aria-label={t('compareAria', { time: formatDate(snap.at) })}
                      >
                        <GitCompareArrows />
                        <span className="max-sm:sr-only">{t('compare')}</span>
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => restore(snap)}>
                        <RotateCcw />
                        {t('restore')}
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
            {otherDocuments.length > 0 && (
              <Button variant="outline" size="sm" className="justify-self-start" onClick={() => startComparing(docValue(otherDocuments[0].id))}>
                <GitCompareArrows />
                {t('compareOther')}
              </Button>
            )}
            <p className="text-xs text-muted-foreground">{t('undoHint')}</p>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}

interface ComparisonViewProps {
  value: string
  onValueChange: (value: string) => void
  snapshots: Snapshot[]
  otherDocuments: ComparableDocument[]
  diff: SectionDiff[]
  formatDate: (at: number) => string
  relative: (at: number) => string
  onBack: () => void
  /** Only when the base is a snapshot of this document. */
  onRestore?: () => void
}

function ComparisonView({ value, onValueChange, snapshots, otherDocuments, diff, formatDate, relative, onBack, onRestore }: ComparisonViewProps) {
  const t = useTranslations('editor.history')
  const totals = countChanges(diff)
  const summary = [
    totals.added > 0 && t('countAdded', { count: totals.added }),
    totals.removed > 0 && t('countRemoved', { count: totals.removed }),
    totals.changed > 0 && t('countChanged', { count: totals.changed }),
  ].filter(Boolean)

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <div className="flex flex-wrap items-end gap-2">
        <label className="flex min-w-0 flex-1 flex-col gap-1.5 text-xs font-medium text-muted-foreground">
          {t('compareWith')}
          <Select value={value} onValueChange={onValueChange}>
            <SelectTrigger className="w-full min-w-0" size="sm">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {snapshots.length > 0 && (
                <SelectGroup>
                  <SelectLabel>{t('groupVersions')}</SelectLabel>
                  {snapshots.map((snap) => (
                    <SelectItem key={snap.at} value={snapValue(snap.at)}>
                      {relative(snap.at)} · {formatDate(snap.at)}
                    </SelectItem>
                  ))}
                </SelectGroup>
              )}
              {otherDocuments.length > 0 && (
                <SelectGroup>
                  <SelectLabel>{t('groupDocuments')}</SelectLabel>
                  {otherDocuments.map((doc) => (
                    <SelectItem key={doc.id} value={docValue(doc.id)}>
                      {doc.name}
                    </SelectItem>
                  ))}
                </SelectGroup>
              )}
            </SelectContent>
          </Select>
        </label>
        {onRestore && (
          <Button size="sm" variant="outline" onClick={onRestore}>
            <RotateCcw />
            {t('restore')}
          </Button>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-xs">
        <p className="font-medium" role="status">
          {summary.length ? summary.join(' · ') : t('noChanges')}
        </p>
        {summary.length > 0 && (
          <p className="flex items-center gap-3 text-muted-foreground" aria-hidden>
            <span className="flex items-center gap-1.5">
              <span className="size-2.5 rounded-sm bg-success/25 ring-1 ring-success/50" />
              {t('legendAdded')}
            </span>
            <span className="flex items-center gap-1.5">
              <span className="size-2.5 rounded-sm bg-destructive/20 ring-1 ring-destructive/50" />
              {t('legendRemoved')}
            </span>
          </p>
        )}
      </div>

      {diff.length > 0 && (
        <div className="-mx-1 max-h-[55vh] space-y-3 overflow-y-auto px-1" tabIndex={0} aria-label={t('compareTitle')}>
          {diff.map((section, index) => (
            <SectionBlock key={`${section.id}-${section.title ?? ''}-${index}`} section={section} />
          ))}
        </div>
      )}

      <Button variant="ghost" size="sm" className="self-start" onClick={onBack}>
        <ArrowLeft />
        {t('back')}
      </Button>
    </div>
  )
}

const STATUS_STYLES: Record<DiffEntry['status'], string> = {
  added: 'border-success/40 bg-success/10 text-success',
  removed: 'border-destructive/40 bg-destructive/10 text-destructive',
  changed: 'border-border bg-muted text-muted-foreground',
}

function StatusBadge({ status }: { status: DiffEntry['status'] }) {
  const t = useTranslations('editor.history')
  return (
    <Badge variant="outline" className={cn('font-medium', STATUS_STYLES[status])}>
      {t(`status.${status}`)}
    </Badge>
  )
}

function SectionBlock({ section }: { section: SectionDiff }) {
  const t = useTranslations('editor.history')
  const heading = section.title || t(`sections.${section.id}`)

  return (
    <section className="rounded-lg border bg-card">
      <header className="flex flex-wrap items-center gap-2 border-b px-3.5 py-2">
        <h3 className="min-w-0 truncate text-[13px] font-semibold">{heading}</h3>
        {section.status && <StatusBadge status={section.status} />}
        {section.reordered && (
          <Badge variant="outline" className="font-medium text-muted-foreground">
            <ArrowUpDown />
            {t('reordered')}
          </Badge>
        )}
      </header>
      {section.entries.length > 0 && (
        <ul className="divide-y">
          {section.entries.map((entry, index) => (
            <li key={index} className="space-y-2 px-3.5 py-2.5">
              {entry.label !== null && (
                <div className="flex min-w-0 items-center gap-2">
                  <StatusBadge status={entry.status} />
                  <span className={cn('min-w-0 truncate text-[13px]', entry.status === 'removed' && 'text-muted-foreground line-through')}>
                    {entry.label || t('untitled')}
                  </span>
                </div>
              )}
              {entry.fields.length > 0 && (
                <dl className="space-y-1.5">
                  {entry.fields.map((field) => (
                    <FieldRow key={field.field} field={field} />
                  ))}
                </dl>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

function FieldRow({ field }: { field: FieldChange }) {
  const t = useTranslations('editor.history')
  return (
    <div className="grid gap-0.5 sm:grid-cols-[8.5rem_1fr] sm:gap-3">
      <dt className="text-xs text-muted-foreground">{t(`fields.${field.field}`)}</dt>
      <dd className="min-w-0 text-[13px] leading-relaxed break-words whitespace-pre-line">
        {field.images ? (
          <PhotoDiff before={field.images.before} after={field.images.after} />
        ) : field.parts.length ? (
          <InlineDiff parts={field.parts} />
        ) : (
          <span className="text-muted-foreground">{t('emptyValue')}</span>
        )}
      </dd>
    </div>
  )
}

/** The two photos side by side, the old one dimmed and framed as removed, the new one as added. */
function PhotoDiff({ before, after }: { before: string | null; after: string | null }) {
  const t = useTranslations('editor.history')
  const thumb = (src: string | null, kind: 'before' | 'after') => {
    const frame = kind === 'before' ? 'ring-destructive/50 opacity-70' : 'ring-success/60'
    return src ? (
      // A data: URL (sanitized on load to an inline image), so there is nothing for next/image to optimise.
      <img src={src} alt={t(kind === 'before' ? 'photoBefore' : 'photoAfter')} className={cn('size-12 rounded-md object-cover ring-2', frame)} />
    ) : (
      <span className={cn('flex size-12 items-center justify-center rounded-md bg-muted text-center text-[11px] leading-tight text-muted-foreground ring-2', frame)}>
        {t('noPhoto')}
      </span>
    )
  }
  return (
    <span className="flex items-center gap-2.5">
      {thumb(before, 'before')}
      <ArrowRight className="size-4 shrink-0 text-muted-foreground" aria-hidden />
      {thumb(after, 'after')}
    </span>
  )
}

/** Unchanged runs longer than this are shortened around the edges so the edits stay in view. */
const MAX_CONTEXT = 160
const CONTEXT_EDGE = 60

function shorten(text: string, position: 'start' | 'middle' | 'end' | 'only') {
  if (text.length <= MAX_CONTEXT || position === 'only') return text
  if (position === 'start') return `…${text.slice(-CONTEXT_EDGE)}`
  if (position === 'end') return `${text.slice(0, CONTEXT_EDGE)}…`
  return `${text.slice(0, CONTEXT_EDGE)} … ${text.slice(-CONTEXT_EDGE)}`
}

function InlineDiff({ parts }: { parts: TextPart[] }) {
  const t = useTranslations('editor.history')
  return (
    <>
      {parts.map((part, index) => {
        if (part.type === 'add')
          return (
            <ins key={index} className="rounded-sm bg-success/15 px-0.5 text-foreground no-underline decoration-success/60 ring-1 ring-success/30">
              <span className="sr-only">{t('legendAdded')}: </span>
              {part.text}
            </ins>
          )
        if (part.type === 'del')
          return (
            <del key={index} className="rounded-sm bg-destructive/10 px-0.5 text-muted-foreground decoration-destructive/70">
              <span className="sr-only">{t('legendRemoved')}: </span>
              {part.text}
            </del>
          )
        const position = parts.length === 1 ? 'only' : index === 0 ? 'start' : index === parts.length - 1 ? 'end' : 'middle'
        return (
          <span key={index} className="text-muted-foreground">
            {shorten(part.text, position)}
          </span>
        )
      })}
    </>
  )
}
