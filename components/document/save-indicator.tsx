'use client'

import { AnimatePresence, m } from 'motion/react'
import { Check } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { SaveStatus } from '@/hooks/use-document-store'

/** Tiny "Guardando… / Guardado" status: everything autosaves, but people still want to see it. */
export function SaveIndicator({ status }: { status: SaveStatus }) {
  const t = useTranslations('editor.saveIndicator')
  const saving = status === 'saving'

  return (
    <div className="flex h-8 items-center text-[12px] text-muted-foreground" role="status" aria-live="polite">
      <AnimatePresence mode="wait" initial={false}>
        <m.span
          key={saving ? 'saving' : 'saved'}
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.18 }}
          className="flex items-center gap-1.5"
        >
          {saving ? (
            <>
              <span className="size-1.5 animate-pulse rounded-full bg-amber-500" />
              {t('saving')}
            </>
          ) : (
            <>
              <m.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 500, damping: 18 }}>
                <Check className="size-3.5 text-emerald-600" strokeWidth={2.5} />
              </m.span>
              {t('saved')}
            </>
          )}
        </m.span>
      </AnimatePresence>
    </div>
  )
}
