'use client'

import { useMemo } from 'react'
import { CheckCircle2, AlertTriangle, XCircle } from 'lucide-react'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { analyzeResume, type CheckStatus } from '@/lib/resume-analysis'
import type { ResumeData, ResumeSettings } from '@/types/resume'

interface ResumeAnalysisDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  data: ResumeData
  settings: ResumeSettings
}

const ICON: Record<CheckStatus, typeof CheckCircle2> = {
  ok: CheckCircle2,
  warn: AlertTriangle,
  fail: XCircle,
}
const COLOR: Record<CheckStatus, string> = {
  ok: 'text-emerald-600 dark:text-emerald-500',
  warn: 'text-amber-600 dark:text-amber-500',
  fail: 'text-destructive',
}

function scoreColor(score: number): string {
  if (score >= 85) return 'text-emerald-600 dark:text-emerald-500'
  if (score >= 60) return 'text-amber-600 dark:text-amber-500'
  return 'text-destructive'
}

export function ResumeAnalysisDialog({ open, onOpenChange, data, settings }: ResumeAnalysisDialogProps) {
  const { score, checks } = useMemo(() => analyzeResume(data, settings), [data, settings])
  const failCount = checks.filter((c) => c.status === 'fail').length
  const warnCount = checks.filter((c) => c.status === 'warn').length

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Revisión del CV</DialogTitle>
        </DialogHeader>

        <div className="flex items-baseline gap-3 border-b pb-4">
          <span className={`font-editorial text-5xl leading-none tabular-nums ${scoreColor(score)}`}>{score}</span>
          <div className="text-sm text-muted-foreground">
            <p className="eyebrow">Puntaje orientativo</p>
            <p className="mt-1">
              {failCount > 0 && `${failCount} a corregir`}
              {failCount > 0 && warnCount > 0 && ' · '}
              {warnCount > 0 && `${warnCount} a mejorar`}
              {failCount === 0 && warnCount === 0 && 'Sin observaciones'}
            </p>
          </div>
        </div>

        <div className="max-h-[55vh] overflow-y-auto divide-y divide-border">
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

        <p className="text-xs text-muted-foreground border-t pt-3">
          Es una revisión automática y orientativa, no una garantía de que un ATS real lea bien tu CV.
        </p>
      </DialogContent>
    </Dialog>
  )
}
