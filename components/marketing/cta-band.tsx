'use client'

import { useTranslations } from 'next-intl'
import { m } from 'motion/react'
import { ArrowRight } from 'lucide-react'
import { Link } from '@/i18n/routing'
import { WordReveal } from '@/components/motion/word-reveal'

export function CtaBand() {
  const t = useTranslations('landing')

  return (
    <section className="mx-auto max-w-5xl px-6 pb-20 md:pb-28">
      <m.div
        initial={{ opacity: 0, y: 40, scale: 0.97 }}
        whileInView={{ opacity: 1, y: 0, scale: 1 }}
        viewport={{ once: true, amount: 0.3 }}
        transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
        className="relative isolate overflow-hidden rounded-[2rem] bg-foreground px-6 py-16 text-center text-background md:py-24"
      >
        <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
          <div className="blob-a absolute -left-20 -top-32 size-96 rounded-full bg-brand/50 blur-3xl" />
          <div className="blob-b absolute -bottom-32 -right-20 size-96 rounded-full bg-brand/25 blur-3xl" />
          <div className="grain absolute inset-0" />
        </div>

        <h2 className="font-editorial balance mx-auto mb-4 max-w-2xl text-3xl tracking-[-0.03em] md:text-5xl">
          <WordReveal text={t('heroTitle')} />
        </h2>
        <p className="mx-auto mb-9 max-w-sm text-[15px] opacity-70">{t('ctaBody')}</p>
        <m.div whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.97 }} className="inline-block">
          <Link
            href="/templates"
            className="group sheen relative inline-flex h-12 items-center gap-2 overflow-hidden rounded-full bg-background px-7 text-[14px] font-medium text-foreground shadow-[var(--shadow-lift)]"
          >
            {t('ctaPrimary')}
            <ArrowRight className="size-4 transition-transform duration-300 group-hover:translate-x-1" />
          </Link>
        </m.div>
      </m.div>
    </section>
  )
}
