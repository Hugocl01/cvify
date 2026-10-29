'use client'

import { useMemo } from 'react'
import { useTranslations } from 'next-intl'
import { m } from 'motion/react'
import { Check, ChevronRight } from 'lucide-react'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { resumeCompleteness, type CompletenessTarget } from '@/lib/completeness'
import type { ResumeData } from '@/types/resume'

const R = 9
const C = 2 * Math.PI * R

/**
 * A small progress ring in the editor header. It answers "what's still empty?" and jumps straight
 * to the right part of the form — the quickest way to get from a blank CV to a complete one.
 */
export function CompletenessMeter({ data, onJump }: { data: ResumeData; onJump: (target: CompletenessTarget) => void }) {
  const t = useTranslations('editor.completeness')
  const { percent, items } = useMemo(() => resumeCompleteness(data), [data])
  const missing = items.filter((item) => !item.done)
  const complete = missing.length === 0
  const tone = complete ? 'stroke-emerald-500' : percent >= 60 ? 'stroke-brand' : 'stroke-amber-500'

  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          className="group mt-2.5 flex w-fit items-center gap-2 whitespace-nowrap rounded-full border bg-card py-1 pl-1.5 pr-3 text-[12px] text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/40 active:scale-[0.98]"
        >
          <svg viewBox="0 0 24 24" className="size-5 -rotate-90" aria-hidden>
            <circle cx="12" cy="12" r={R} className="fill-none stroke-muted" strokeWidth="3" />
            <m.circle
              cx="12"
              cy="12"
              r={R}
              className={`fill-none ${tone}`}
              strokeWidth="3"
              strokeLinecap="round"
              strokeDasharray={C}
              initial={false}
              animate={{ strokeDashoffset: C * (1 - percent / 100) }}
              transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
            />
          </svg>
          <span className="tabular-nums" aria-hidden>{percent} %</span>
          <span className="sr-only">{complete ? t('complete') : t('percent', { percent })}</span>
        </button>
      </PopoverTrigger>
      <PopoverContent aria-label={t('title')} align="start" className="w-72 p-3">
        <p className="mb-2 text-[13px] font-medium">{t('title')}</p>
        {complete ? (
          <p className="flex items-center gap-1.5 text-[13px] text-emerald-700 dark:text-emerald-500">
            <Check className="size-4" strokeWidth={2.5} />
            {t('allDone')}
          </p>
        ) : (
          <>
            <p className="eyebrow mb-1.5">{t('missing')}</p>
            <ul className="space-y-0.5">
              {missing.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => onJump(item.target)}
                    className="flex w-full items-center justify-between rounded-md px-2 py-1.5 text-left text-[13px] transition-colors hover:bg-accent"
                  >
                    {t(`items.${item.id}`)}
                    <ChevronRight className="size-3.5 text-muted-foreground" />
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
      </PopoverContent>
    </Popover>
  )
}
