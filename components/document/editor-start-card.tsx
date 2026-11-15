'use client'

import type { ReactNode } from 'react'
import { useTranslations } from 'next-intl'
import type { BuilderNamespace } from './editor-namespace'

/** The card an empty document shows at the top of its form: what to do first. The editor adds its buttons as children. */
export function EditorStartCard({ namespace, children }: { namespace: BuilderNamespace; children: ReactNode }) {
  const t = useTranslations(namespace)
  return (
    <div className="chrome-in my-6 rounded-xl bg-card border p-5">
      <p className="text-[15px] font-medium tracking-tight">{t('startTitle')}</p>
      <p className="text-[13px] text-muted-foreground mt-1 mb-4 max-w-xs leading-relaxed">{t('startBody')}</p>
      {children}
    </div>
  )
}
