'use client'

import type { ReactNode } from 'react'
import { m } from 'motion/react'
import { FileQuestion, TriangleAlert } from 'lucide-react'

/** Full-page message (404, unexpected error) with a gently floating document illustration. */
export function StatusScreen({
  variant,
  title,
  body,
  children,
}: {
  variant: 'not-found' | 'error'
  title: string
  body: string
  children: ReactNode
}) {
  const Icon = variant === 'error' ? TriangleAlert : FileQuestion
  const ease = [0.16, 1, 0.3, 1] as const

  return (
    <div className="relative isolate flex min-h-screen items-center justify-center overflow-hidden bg-background px-6">
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <div className="blob-a absolute left-1/2 top-1/3 size-96 -translate-x-1/2 rounded-full bg-brand/15 blur-3xl" />
        <div className="bg-dots absolute inset-0" />
      </div>

      <div className="max-w-sm text-center">
        <m.div
          initial={{ opacity: 0, scale: 0.8, rotate: -8 }}
          animate={{ opacity: 1, scale: 1, rotate: 0 }}
          transition={{ type: 'spring', stiffness: 160, damping: 14 }}
          className="mx-auto mb-8 w-fit"
        >
          <m.div
            animate={{ y: [0, -10, 0], rotate: [-2, 2, -2] }}
            transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
            className="grid size-24 place-items-center rounded-3xl border bg-card shadow-[var(--shadow-lift-hover)]"
          >
            <Icon className="size-10 text-brand" strokeWidth={1.3} />
          </m.div>
        </m.div>
        <m.h1
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease, delay: 0.15 }}
          className="font-editorial text-2xl tracking-[-0.02em]"
        >
          {title}
        </m.h1>
        <m.p
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease, delay: 0.25 }}
          className="mb-7 mt-2 text-sm leading-relaxed text-muted-foreground"
        >
          {body}
        </m.p>
        <m.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease, delay: 0.35 }}>
          {children}
        </m.div>
      </div>
    </div>
  )
}
