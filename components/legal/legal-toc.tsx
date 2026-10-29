'use client'

import { useEffect, useState } from 'react'
import { useTranslations } from 'next-intl'
import { m } from 'motion/react'

export function LegalToc({ sections }: { sections: { heading: string; slug: string }[] }) {
  const t = useTranslations('common')
  const [active, setActive] = useState(sections[0]?.slug)

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) setActive(entry.target.id)
        })
      },
      { rootMargin: '-10% 0px -70% 0px' },
    )
    const els = sections
      .map((s) => document.getElementById(s.slug))
      .filter((el): el is HTMLElement => el !== null)
    els.forEach((el) => observer.observe(el))
    return () => observer.disconnect()
  }, [sections])

  return (
    <nav aria-label={t('onThisPage')} className="hidden lg:block sticky top-24 self-start w-52 shrink-0 pt-1">
      <ul className="space-y-2.5 text-[13px] border-l">
        {sections.map((s) => (
          <li key={s.slug} className="relative pl-3 -ml-px">
            {active === s.slug && (
              <m.span
                layoutId="toc-indicator"
                className="absolute inset-y-0 left-0 w-0.5 rounded-full bg-brand"
                transition={{ type: 'spring', stiffness: 400, damping: 32 }}
              />
            )}
            <a
              href={`#${s.slug}`}
              className={active === s.slug ? 'text-foreground font-medium' : 'text-muted-foreground hover:text-foreground transition-colors'}
            >
              {s.heading}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  )
}
