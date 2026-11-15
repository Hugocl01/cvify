'use client'

import type { LucideIcon } from 'lucide-react'
import { AnimatePresence, m } from 'motion/react'

// A section row header: small icon, sentence-case label and, when the section has entries, their count in tabular figures.
export function SectionLabel({ icon: Icon, label, count }: { icon: LucideIcon; label: string; count?: number }) {
  return (
    <span className="flex items-center gap-2.5">
      <Icon className="w-4 h-4 text-muted-foreground/70 shrink-0" strokeWidth={1.75} />
      <span className="text-[13px] font-medium tracking-tight">{label}</span>
      <AnimatePresence initial={false}>
        {count != null && count > 0 && (
          <m.span
            key={count}
            initial={{ scale: 0.4, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.4, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 500, damping: 22 }}
            className="grid h-[18px] min-w-[18px] place-items-center rounded-full bg-brand-soft px-1 text-[10.5px] font-medium text-brand tabular-nums"
          >
            {count}
          </m.span>
        )}
      </AnimatePresence>
    </span>
  )
}
