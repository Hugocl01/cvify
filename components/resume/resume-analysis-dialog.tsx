'use client'

import { useMemo } from 'react'
import { useTranslations } from 'next-intl'
import { CheckCircle2, AlertTriangle, XCircle, Lightbulb, ScanSearch } from 'lucide-react'
import { m } from 'motion/react'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { trackEvent } from '@/lib/analytics'
import { analyzeAts, type AtsReport } from '@/lib/ats-score'
import { analyzeResume, type CheckStatus, type ResumeAnalysis } from '@/lib/resume-analysis'
import type { ResumeData, ResumeSettings } from '@/types/resume'

interface ResumeAnalysisDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  data: ResumeData
  settings: ResumeSettings
  /** Lets the ATS tab offer a one-click switch to an ATS-friendly template. */
  onApplySettings?: (settings: Partial<ResumeSettings>) => void
}

const ICON: Record<CheckStatus, typeof CheckCircle2> = {
  ok: CheckCircle2,
  warn: AlertTriangle,
  fail: XCircle,
}
const COLOR: Record<CheckStatus, string> = {
  ok: 'text-emerald-700 dark:text-emerald-500',
  warn: 'text-amber-600 dark:text-amber-500',
  fail: 'text-destructive',
}

// Stable empty result while the dialog is closed, so the (non-trivial)
// heuristic pass doesn't re-run on every keystroke in the rest of the editor
// just because this always-mounted dialog re-renders.
const EMPTY_ANALYSIS: ResumeAnalysis = { score: 0, checks: [] }
const EMPTY_ATS: AtsReport = { score: 0, factors: [] }

function scoreColor(score: number): string {
  if (score >= 85) return 'text-emerald-700 dark:text-emerald-500'
  if (score >= 60) return 'text-amber-600 dark:text-amber-500'
  return 'text-destructive'
}

function AtsPanel({ report, onApplyTemplate, t }: { report: AtsReport; onApplyTemplate?: () => void; t: ReturnType<typeof useTranslations> }) {
  const level = report.score >= 80 ? 'high' : report.score >= 55 ? 'medium' : 'low'
  const r = 34
  const c = 2 * Math.PI * r
  const layoutNotOk = report.factors.find((f) => f.id === 'layout')?.status !== 'ok'

  return (
    <div>
      <div className="flex items-center gap-5 border-b pb-4">
        <div className="relative size-20 shrink-0">
          <svg viewBox="0 0 80 80" className="size-20 -rotate-90" aria-hidden>
            <circle cx="40" cy="40" r={r} className="fill-none stroke-muted" strokeWidth="7" />
            <m.circle
              cx="40"
              cy="40"
              r={r}
              className={`fill-none ${level === 'high' ? 'stroke-emerald-500' : level === 'medium' ? 'stroke-amber-500' : 'stroke-destructive'}`}
              strokeWidth="7"
              strokeLinecap="round"
              strokeDasharray={c}
              initial={{ strokeDashoffset: c }}
              animate={{ strokeDashoffset: c * (1 - report.score / 100) }}
              transition={{ duration: 1, ease: [0.16, 1, 0.3, 1] }}
            />
          </svg>
          <span className={`absolute inset-0 grid place-items-center font-editorial text-2xl tabular-nums ${scoreColor(report.score)}`}>{report.score}</span>
        </div>
        <div className="min-w-0">
          <p className="eyebrow">{t('ats.title')}</p>
          <p className="mt-0.5 text-sm font-medium">{t(`ats.levels.${level}`)}</p>
          <p className="mt-1 text-xs text-muted-foreground">{t('ats.subtitle')}</p>
        </div>
      </div>
      <div className="max-h-[48vh] divide-y divide-border overflow-y-auto" tabIndex={0} role="region" aria-label={t('ats.title')}>
        {[...report.factors].sort((a, b) => a.points / a.max - b.points / b.max).map((f) => {
          const Icon = ICON[f.status]
          return (
            <div key={f.id} className="flex gap-3 py-3">
              <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${COLOR[f.status]}`} strokeWidth={1.75} />
              <div className="min-w-0 flex-1">
                <p className="flex items-center justify-between gap-2 text-[13px] font-medium">
                  {t(`ats.labels.${f.id}`)}
                  <span className="text-[11px] font-normal tabular-nums text-muted-foreground">{f.points}/{f.max}</span>
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">{t(`ats.factors.${f.id}.${f.status}`)}</p>
              </div>
            </div>
          )
        })}
      </div>
      {layoutNotOk && onApplyTemplate && (
        <Button size="sm" variant="outline" className="mt-3" onClick={onApplyTemplate}>
          <ScanSearch />
          {t('ats.useAtsTemplate')}
        </Button>
      )}
    </div>
  )
}

export function ResumeAnalysisDialog({ open, onOpenChange, data, settings, onApplySettings }: ResumeAnalysisDialogProps) {
  const t = useTranslations('analysis')
  const { score, checks } = useMemo(
    () => (open ? analyzeResume(data, settings, t) : EMPTY_ANALYSIS),
    [open, data, settings, t],
  )
  const ats = useMemo(() => (open ? analyzeAts(data, settings) : EMPTY_ATS), [open, data, settings])
  const failCount = checks.filter((c) => c.status === 'fail').length
  const warnCount = checks.filter((c) => c.status === 'warn').length

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{t('dialogTitle')}</DialogTitle>
        </DialogHeader>

        <Tabs defaultValue="content" className="gap-4" onValueChange={(value) => value === 'ats' && trackEvent('ats_review_opened')}>
          <TabsList className="w-full">
            <TabsTrigger value="content">{t('tabContent')}</TabsTrigger>
            <TabsTrigger value="ats">{t('tabAts')}</TabsTrigger>
          </TabsList>
          <TabsContent value="content">
        <div className="flex items-baseline gap-3 border-b pb-4">
          <span className={`font-editorial text-5xl leading-none tabular-nums ${scoreColor(score)}`}>{score}</span>
          <div className="text-sm text-muted-foreground">
            <p className="eyebrow">{t('scoreLabel')}</p>
            <p className="mt-1">
              {failCount > 0 && t('toFix', { count: failCount })}
              {failCount > 0 && warnCount > 0 && ' · '}
              {warnCount > 0 && t('toImprove', { count: warnCount })}
              {failCount === 0 && warnCount === 0 && t('noObservations')}
            </p>
          </div>
        </div>

        {/* One scroll region for everything that can grow (checks + ATS tips) —
            keeping them in separate containers meant the dialog's total height
            could exceed the viewport with no way to reach the rest of it. */}
        <div className="max-h-[60vh] overflow-y-auto" tabIndex={0} role="region" aria-label={t('dialogTitle')}>
          <div className="divide-y divide-border">
            {checks.map((c) => {
              const Icon = ICON[c.status]
              return (
                <div key={c.id} className="flex gap-3 py-3">
                  <Icon className={`w-4 h-4 mt-0.5 shrink-0 ${COLOR[c.status]}`} strokeWidth={1.75} />
                  <div className="min-w-0">
                    <p className="text-[13px] font-medium">{c.label}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">{c.detail}</p>
                  </div>
                </div>
              )
            })}
          </div>

          <div className="border-t pt-3 space-y-2">
            <p className="flex items-center gap-1.5 text-[13px] font-medium">
              <Lightbulb className="w-3.5 h-3.5 text-amber-600 dark:text-amber-500" strokeWidth={1.75} />
              {t('atsTips.title')}
            </p>
            <ul className="text-xs text-muted-foreground space-y-1.5 list-disc pl-4">
              <li>{t('atsTips.keywords')}</li>
              <li>{t('atsTips.wordFormat')}</li>
              <li>{t('atsTips.noHiddenText')}</li>
              <li>{t('atsTips.atsTemplates')}</li>
            </ul>
          </div>
        </div>

          </TabsContent>
          <TabsContent value="ats">
            <AtsPanel report={ats} t={t} onApplyTemplate={onApplySettings ? () => onApplySettings({ template: 'ats-basic' }) : undefined} />
          </TabsContent>
        </Tabs>

        <p className="text-xs text-muted-foreground border-t pt-3">{t('disclaimer')}</p>
      </DialogContent>
    </Dialog>
  )
}
