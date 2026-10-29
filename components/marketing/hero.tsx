import { useTranslations } from 'next-intl'
import type { CSSProperties } from 'react'
import { ArrowRight, Check, Sparkles } from 'lucide-react'
import { Link } from '@/i18n/routing'
import { Button } from '@/components/ui/button'
import { WordReveal } from '@/components/motion/word-reveal'
import { HeroDemo } from './hero-demo'
import { TEMPLATE_COUNT } from '@/lib/template-registry'

const delay = (ms: number) => ({ '--d': `${ms}ms` }) as CSSProperties

export function Hero() {
  const t = useTranslations('landing')
  const points = t.raw('heroPoints') as string[]

  return (
    <section className="relative isolate overflow-hidden">
      {/* Ambient background: drifting colour blobs, a fading dot grid and film grain */}
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <div className="blob-a absolute -left-24 -top-24 size-[28rem] rounded-full bg-brand/20 blur-3xl" />
        <div className="blob-b absolute -right-16 top-24 size-[24rem] rounded-full bg-emerald-400/15 blur-3xl dark:bg-emerald-500/10" />
        <div className="bg-dots absolute inset-0" />
        <div className="grain absolute inset-0" />
      </div>

      <div className="mx-auto max-w-5xl px-6 pb-20 pt-14 md:pb-28 md:pt-24">
        <div className="grid items-center gap-14 md:grid-cols-[1.05fr_0.95fr] md:gap-10">
          <div className="text-center md:text-left">
            <div
              className="chrome-in mb-6 inline-flex items-center gap-2 rounded-full border bg-card/70 py-1 pl-2 pr-3.5 text-[12px] font-medium shadow-sm backdrop-blur"
            >
              <span className="grid size-5 place-items-center rounded-full bg-brand-soft text-brand">
                <Sparkles className="size-3" />
              </span>
              {t('heroBadge')}
            </div>

            <h1 className="font-editorial balance mb-6 text-[38px] leading-[1.04] tracking-[-0.035em] md:text-[56px]">
              <WordReveal text={t('heroTitle')} delay={0.15} highlightLast={2} />
            </h1>

            <p
              style={delay(550)}
              className="chrome-in mx-auto mb-9 max-w-md text-[16px] leading-relaxed text-muted-foreground md:mx-0"
            >
              {t('heroSubtitle', { count: TEMPLATE_COUNT })}
            </p>

            <div
              style={delay(700)}
              className="chrome-in flex flex-wrap items-center justify-center gap-3 md:justify-start"
            >
              <Button size="lg" asChild className="group sheen relative h-11 overflow-hidden rounded-full px-6 text-[14px] shadow-[var(--shadow-lift)]">
                <Link href="/templates">
                  {t('ctaPrimary')}
                  <ArrowRight className="transition-transform duration-300 group-hover:translate-x-1" />
                </Link>
              </Button>
              <Button size="lg" variant="ghost" asChild className="h-11 rounded-full px-5 text-[14px]">
                <a href="#como-funciona">{t('ctaSecondary')}</a>
              </Button>
            </div>

            <ul className="mt-9 flex flex-wrap justify-center gap-x-5 gap-y-2 md:justify-start">
              {points.map((point, i) => (
                <li
                  key={point}
                  style={delay(950 + i * 100)}
                  className="chrome-in flex items-center gap-1.5 text-[12.5px] text-muted-foreground"
                >
                  <Check className="size-3.5 text-brand" strokeWidth={2.5} />
                  {point}
                </li>
              ))}
            </ul>
          </div>

          <div className="px-3 md:px-0">
            <HeroDemo />
          </div>
        </div>
      </div>
    </section>
  )
}
