'use client'

import { useDeferredValue, useMemo, useState } from 'react'
import { useTranslations } from 'next-intl'
import { m } from 'motion/react'
import { Check, FileText, Plus, Target } from 'lucide-react'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Textarea } from '@/components/ui/textarea'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { matchJob } from '@/lib/job-match'
import { trackEvent } from '@/lib/analytics'
import type { ResumeData } from '@/types/resume'

interface JobMatchDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** The posting is remembered per document. Mount with `key={docId}` so switching documents loads the right one. */
  docId: string
  data: ResumeData
  onAddSkill: (skill: string) => void
  /** Builds a cover letter draft for this posting; the caller creates the document. */
  onCreateLetter: (input: { posting: string; company: string; role: string }) => void
}

const storageKey = (docId: string) => `cvify-job-${docId}`

function readPosting(docId: string): string {
  try {
    return localStorage.getItem(storageKey(docId)) ?? ''
  } catch {
    return ''
  }
}

function scoreTone(score: number) {
  if (score >= 70) return { text: 'text-emerald-700 dark:text-emerald-500', stroke: 'stroke-emerald-500' }
  if (score >= 40) return { text: 'text-amber-600 dark:text-amber-500', stroke: 'stroke-amber-500' }
  return { text: 'text-destructive', stroke: 'stroke-destructive' }
}

export function JobMatchDialog({ open, onOpenChange, docId, data, onAddSkill, onCreateLetter }: JobMatchDialogProps) {
  const t = useTranslations('editor.jobMatch')
  const [posting, setPosting] = useState(() => readPosting(docId))
  const [company, setCompany] = useState('')
  const [role, setRole] = useState('')
  const deferred = useDeferredValue(posting)
  const result = useMemo(() => (open ? matchJob(deferred, data) : null), [open, deferred, data])

  const onChange = (value: string) => {
    if (!posting.trim() && value.trim()) trackEvent('job_match_used')
    setPosting(value)
    try {
      localStorage.setItem(storageKey(docId), value)
    } catch {
      // not critical
    }
  }

  const hasResult = result !== null && (result.matched.length > 0 || result.missing.length > 0)
  const tone = scoreTone(result?.score ?? 0)
  const r = 26
  const c = 2 * Math.PI * r

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Target className="size-4" />
            {t('title')}
          </DialogTitle>
          <DialogDescription>{t('description')}</DialogDescription>
        </DialogHeader>

        <Textarea
          value={posting}
          onChange={(e) => onChange(e.target.value)}
          placeholder={t('placeholder')}
          className="max-h-48 min-h-28 resize-none"
          aria-label={t('title')}
        />

        {hasResult && result && (
          <div className="max-h-[42vh] space-y-5 overflow-y-auto" tabIndex={0} role="region" aria-label={t('title')}>
            <div className="flex items-center gap-4">
              <div className="relative size-16 shrink-0">
                <svg viewBox="0 0 64 64" className="size-16 -rotate-90" aria-hidden>
                  <circle cx="32" cy="32" r={r} className="fill-none stroke-muted" strokeWidth="6" />
                  <m.circle
                    cx="32"
                    cy="32"
                    r={r}
                    className={`fill-none ${tone.stroke}`}
                    strokeWidth="6"
                    strokeLinecap="round"
                    strokeDasharray={c}
                    initial={false}
                    animate={{ strokeDashoffset: c * (1 - result.score / 100) }}
                    transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
                  />
                </svg>
                <span className={`absolute inset-0 grid place-items-center font-editorial text-lg tabular-nums ${tone.text}`}>{result.score}%</span>
              </div>
              <p className="text-sm text-muted-foreground">
                {t('summary', { matched: result.matched.length, total: result.matched.length + result.missing.length })}
              </p>
            </div>

            {result.missing.length > 0 && (
              <div>
                <p className="eyebrow mb-2">{t('missing')}</p>
                <div className="flex flex-wrap gap-1.5">
                  {result.missing.map((kw) => (
                    <button
                      key={kw.term}
                      type="button"
                      onClick={() => onAddSkill(kw.term)}
                      title={t('addSkill', { term: kw.term })}
                      className="group inline-flex items-center gap-1 rounded-full border border-dashed px-2.5 py-1 text-xs transition-colors hover:border-brand hover:bg-brand-soft hover:text-brand active:scale-95"
                    >
                      <Plus className="size-3 opacity-60 transition-transform group-hover:rotate-90" />
                      {kw.term}
                    </button>
                  ))}
                </div>
                <p className="mt-2 text-xs text-muted-foreground">{t('honesty')}</p>
              </div>
            )}

            {result.matched.length > 0 && (
              <div>
                <p className="eyebrow mb-2">{t('matched')}</p>
                <div className="flex flex-wrap gap-1.5">
                  {result.matched.map((kw) => (
                    <span key={kw.term} className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2.5 py-1 text-xs text-emerald-800 dark:text-emerald-400">
                      <Check className="size-3" strokeWidth={2.5} />
                      {kw.term}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {!hasResult && <p className="py-2 text-center text-xs text-muted-foreground">{t('empty')}</p>}

        <div className="space-y-2.5 rounded-xl border bg-muted/30 p-3">
          <p className="flex items-center gap-1.5 text-[13px] font-medium">
            <FileText className="size-3.5" />
            {t('letterTitle')}
          </p>
          <div className="grid gap-2 sm:grid-cols-2">
            <Input value={company} onChange={(e) => setCompany(e.target.value)} placeholder={t('companyPlaceholder')} aria-label={t('companyPlaceholder')} />
            <Input value={role} onChange={(e) => setRole(e.target.value)} placeholder={t('rolePlaceholder')} aria-label={t('rolePlaceholder')} />
          </div>
          <Button
            type="button"
            size="sm"
            onClick={() => {
              trackEvent('letter_draft_created')
              onCreateLetter({ posting, company, role })
              onOpenChange(false)
            }}
          >
            <FileText />
            {t('letterCta')}
          </Button>
          <p className="text-[11px] leading-relaxed text-muted-foreground">{t('letterHint')}</p>
        </div>
        <p className="border-t pt-3 text-xs text-muted-foreground">{t('privacy')}</p>
      </DialogContent>
    </Dialog>
  )
}
