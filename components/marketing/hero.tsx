import { useTranslations } from 'next-intl'
import type { CSSProperties, ReactNode } from 'react'
import { ArrowRight, Check, Sparkles } from 'lucide-react'
import { Link } from '@/i18n/routing'
import { Button } from '@/components/ui/button'
import { WordReveal } from '@/components/motion/word-reveal'
import { HeroDemo } from './hero-demo'
import { TEMPLATE_COUNT } from '@/lib/template-registry'

const delay = (ms: number) => ({ '--d': `${ms}ms` }) as CSSProperties

export function Hero({ children }: { children?: ReactNode }) {
  const t = useTranslations('landing')
  const points = t.raw('heroPoints') as string[]

  return (
    // -mt-16 pulls the section up under the sticky SiteNav (h-16) so its ambient background shows through the transparent header at scroll 0; pt-16 keeps the content where it was.
    // min-h-svh makes the hero exactly one screen tall (taller only if the content needs it), and `children` (the stats strip) sits at its foot, so the grain ends where the first screen ends.
    <section className="relative isolate -mt-16 flex min-h-svh flex-col overflow-hidden pt-16">
      {/* Ambient background: drifting colour blobs, a fading dot grid and film grain. Dissolves over the last 6rem so it never ends in a hard line. */}
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 [mask-image:linear-gradient(to_bottom,#000_calc(100%-6rem),transparent)]">
        <div className="blob-a absolute -left-24 -top-24 size-[28rem] rounded-full bg-brand/20 blur-3xl" />
        <div className="blob-b absolute -right-16 top-24 size-[24rem] rounded-full bg-emerald-400/15 blur-3xl dark:bg-emerald-500/10" />
        <div className="bg-dots absolute inset-0" />
        <div className="grain absolute inset-0" />
      </div>

      <div className="mx-auto flex w-full max-w-5xl flex-1 items-center px-6 pb-10 pt-10 md:pb-10 md:pt-12 md:[@media(max-height:860px)]:pt-8">
        <div className="grid w-full items-center gap-14 md:grid-cols-[1.05fr_0.95fr] md:gap-10">
          <div className="text-center md:text-left">
            <div
              className="chrome-in mb-6 inline-flex items-center gap-2 rounded-full border bg-card/70 py-1 pl-2 pr-3.5 text-[12px] font-medium shadow-sm backdrop-blur"
            >
              <span className="grid size-5 place-items-center rounded-full bg-brand-soft text-brand">
                <Sparkles className="size-3" />
              </span>
              {t('heroBadge')}
            </div>

            <h1 className="font-editorial balance mb-6 text-[38px] leading-[1.04] tracking-[-0.035em] md:text-[56px] md:[@media(max-height:860px)]:text-[46px]">
              <WordReveal text={t('heroTitle')} delay={0.15} highlightLast={2} />
            </h1>

            <p
              style={delay(550)}
              className="chrome-in mx-auto mb-9 max-w-md md:[@media(max-height:860px)]:mb-7 text-[16px] leading-relaxed text-muted-foreground md:mx-0"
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
              {/* The default ghost hover (bg-accent) is almost the page colour here, so this one gets a visible card, border and shadow on hover. */}
              <Button
                size="lg"
                variant="ghost"
                asChild
                className="h-11 rounded-full border border-transparent px-5 text-[14px] hover:border-border hover:bg-card hover:shadow-[var(--shadow-lift)] dark:hover:bg-card"
              >
                <a href="#como-funciona">{t('ctaSecondary')}</a>
              </Button>
            </div>

            <ul className="mt-9 md:[@media(max-height:860px)]:mt-6 flex flex-wrap justify-center gap-x-5 gap-y-2 md:justify-start">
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
      {children}
    </section>
  )
}
