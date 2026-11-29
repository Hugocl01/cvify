'use client'

import { AnimatePresence, m } from 'motion/react'
import { AlertTriangle, Check } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { SaveStatus } from '@/hooks/use-document-store'

/** Tiny "Guardando… / Guardado / Sin guardar" status: everything autosaves, but people still want to see it. */
export function SaveIndicator({ status }: { status: SaveStatus }) {
  const t = useTranslations('editor.saveIndicator')
  const tBuilder = useTranslations('editor.builder')
  const state = status === 'saving' ? 'saving' : status === 'error' ? 'error' : 'saved'

  return (
    <div className="flex h-8 items-center text-[12px] text-muted-foreground" role="status" aria-live="polite">
      <AnimatePresence mode="wait" initial={false}>
        <m.span
          key={state}
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.18 }}
          className="flex items-center gap-1.5"
        >
          {state === 'saving' && (
            <>
              <span className="size-1.5 animate-pulse rounded-full bg-warning" />
              {t('saving')}
            </>
          )}
          {state === 'error' && (
            // Stays up until a write succeeds: the toast that explains why only shows once and then goes away.
            <span className="flex items-center gap-1.5 font-medium text-destructive" title={tBuilder('storageFullDescription')}>
              <AlertTriangle className="size-3.5" strokeWidth={2.25} />
              {t('error')}
            </span>
          )}
          {state === 'saved' && (
            <>
              <m.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 500, damping: 18 }}>
                <Check className="size-3.5 text-success" strokeWidth={2.5} />
              </m.span>
              {t('saved')}
            </>
          )}
        </m.span>
      </AnimatePresence>
    </div>
  )
}
