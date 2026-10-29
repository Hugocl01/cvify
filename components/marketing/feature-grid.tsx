'use client'

import { useTranslations } from 'next-intl'
import { m } from 'motion/react'
import { LayoutTemplate, RefreshCw, FileDown, ShieldCheck, CheckCircle2, type LucideIcon } from 'lucide-react'
import { Reveal, Stagger, StaggerItem } from '@/components/motion/reveal'
import { Spotlight } from '@/components/motion/spotlight'
import { cn } from '@/lib/utils'
import { TEMPLATE_COUNT } from '@/lib/template-registry'

function FeatureCard({
  icon: Icon,
  title,
  body,
  className,
  children,
  wide,
}: {
  icon: LucideIcon
  title: string
  body: string
  className?: string
  children?: React.ReactNode
  /** Full-width variant: copy on the left, `children` on the right. */
  wide?: boolean
}) {
  return (
    <StaggerItem className={className}>
      <m.div whileHover={{ y: -4 }} transition={{ type: 'spring', stiffness: 300, damping: 22 }} className="h-full">
        <Spotlight
          className={cn(
            'group flex h-full rounded-2xl border bg-card p-6 shadow-[var(--shadow-lift)] transition-shadow duration-300 hover:shadow-[var(--shadow-lift-hover)]',
            wide ? 'flex-col gap-6 sm:flex-row sm:items-center sm:justify-between' : 'flex-col',
          )}
        >
          <div className={wide ? 'max-w-md' : undefined}>
            <div className="mb-5 grid size-10 place-items-center rounded-xl bg-muted text-foreground transition-colors duration-300 group-hover:bg-brand-soft group-hover:text-brand">
              <Icon className="size-5 transition-transform duration-500 ease-[var(--ease-out-expo)] group-hover:scale-110 group-hover:-rotate-6" strokeWidth={1.6} />
            </div>
            <p className="mb-1.5 text-[15px] font-medium tracking-tight">{title}</p>
            <p className="text-[13px] leading-relaxed text-muted-foreground">{body}</p>
          </div>
          {children && <div className={wide ? 'sm:pr-6' : 'mt-auto pt-6'}>{children}</div>}
        </Spotlight>
      </m.div>
    </StaggerItem>
  )
}

/** Review-score ring that draws itself when scrolled into view. */
function ScoreRing({ score }: { score: number }) {
  const r = 22
  const c = 2 * Math.PI * r
  return (
    <div className="flex items-center gap-4">
      <svg viewBox="0 0 56 56" className="size-14 -rotate-90" aria-hidden>
        <circle cx="28" cy="28" r={r} className="fill-none stroke-muted" strokeWidth="5" />
        <m.circle
          cx="28"
          cy="28"
          r={r}
          className="fill-none stroke-brand"
          strokeWidth="5"
          strokeLinecap="round"
          strokeDasharray={c}
          initial={{ strokeDashoffset: c }}
          whileInView={{ strokeDashoffset: c * (1 - score / 100) }}
          viewport={{ once: true }}
          transition={{ duration: 1.4, ease: [0.16, 1, 0.3, 1], delay: 0.3 }}
        />
      </svg>
      <span className="font-editorial text-2xl tabular-nums">{score}<span className="text-sm text-muted-foreground">/100</span></span>
    </div>
  )
}

export function FeatureGrid() {
  const t = useTranslations('landing')

  return (
    <section className="mx-auto max-w-5xl px-6 pb-24 md:pb-32">
      <Reveal className="mb-10 max-w-lg">
        <h2 className="font-editorial text-3xl tracking-[-0.03em] md:text-4xl">{t('featuresTitle')}</h2>
      </Reveal>

      <Stagger className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-4">
        {/* Privacy: the one dark card, anchoring the grid */}
        <StaggerItem className="sm:col-span-2 md:row-span-2">
          <m.div whileHover={{ y: -4 }} transition={{ type: 'spring', stiffness: 300, damping: 22 }} className="h-full">
            <div className="group relative flex h-full min-h-72 flex-col justify-end overflow-hidden rounded-2xl bg-foreground p-7 text-background shadow-[var(--shadow-lift)]">
              <div aria-hidden className="absolute right-8 top-8 grid size-40 place-items-center">
                {[0, 1, 2].map((ring) => (
                  <m.span
                    key={ring}
                    className="absolute inset-0 rounded-full border border-background/25"
                    animate={{ scale: [0.5, 1.15], opacity: [0.7, 0] }}
                    transition={{ duration: 3.6, repeat: Infinity, delay: ring * 1.2, ease: 'easeOut' }}
                  />
                ))}
                <div className="relative grid size-16 place-items-center rounded-2xl bg-background/10 ring-1 ring-background/20 backdrop-blur transition-transform duration-500 group-hover:scale-110">
                  <ShieldCheck className="size-8" strokeWidth={1.4} />
                </div>
              </div>
              <p className="mb-2 text-[19px] font-medium tracking-tight">{t('feature4Title')}</p>
              <p className="max-w-xs text-[13.5px] leading-relaxed opacity-70">{t('feature4Body')}</p>
            </div>
          </m.div>
        </StaggerItem>

        <FeatureCard icon={LayoutTemplate} title={t('feature1Title', { count: TEMPLATE_COUNT })} body={t('feature1Body')} className="md:col-span-2" />
        <FeatureCard icon={RefreshCw} title={t('feature2Title')} body={t('feature2Body')} />
        <FeatureCard icon={FileDown} title={t('feature3Title')} body={t('feature3Body')} />
        <FeatureCard
          icon={CheckCircle2}
          title={t('feature6Title')}
          body={t('feature6Body')}
          className="sm:col-span-2 md:col-span-4"
          wide
        >
          <ScoreRing score={87} />
        </FeatureCard>
      </Stagger>
    </section>
  )
}
