'use client'

import { useRef, useState } from 'react'
import { useTranslations } from 'next-intl'
import { m, useMotionValueEvent, useScroll, useSpring, type MotionValue } from 'motion/react'
import { LayoutTemplate, PenLine, Download } from 'lucide-react'
import { Reveal } from '@/components/motion/reveal'
import { TEMPLATE_COUNT } from '@/lib/template-registry'
import { cn } from '@/lib/utils'

const STEPS = [
  { key: 'step1', icon: LayoutTemplate },
  { key: 'step2', icon: PenLine },
  { key: 'step3', icon: Download },
] as const

/** One step: its icon and number light up once the progress rail has reached it. */
function Step({ index, icon: Icon, progress, title, body }: { index: number; icon: (typeof STEPS)[number]['icon']; progress: MotionValue<number>; title: string; body: string }) {
  const [reached, setReached] = useState(false)
  // Steps sit at 0, 50 and 100 % of the rail; the first counts as reached as soon as the rail starts.
  const threshold = index === 0 ? 0.02 : index / (STEPS.length - 1) - 0.04
  useMotionValueEvent(progress, 'change', (value) => setReached(value >= threshold))

  return (
    <Reveal delay={index * 120} className="relative pl-14 md:pl-0 md:pt-14">
      <div
        className={cn(
          'absolute left-0 top-0 grid size-10 place-items-center rounded-full border bg-card shadow-[var(--shadow-lift)] transition-all duration-500',
          reached && 'scale-110 border-brand bg-brand-soft',
        )}
      >
        <Icon className="size-[18px] text-brand" strokeWidth={1.7} />
      </div>
      <p className={cn('eyebrow mb-2 tabular-nums transition-colors duration-500', reached && 'text-brand')}>0{index + 1}</p>
      <h3 className="mb-2 text-[17px] font-medium tracking-tight">{title}</h3>
      <p className="max-w-xs text-[13.5px] leading-relaxed text-muted-foreground">{body}</p>
    </Reveal>
  )
}

export function HowItWorks() {
  const t = useTranslations('landing')
  const ref = useRef<HTMLDivElement>(null)
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 75%', 'end 60%'] })
  const line = useSpring(scrollYProgress, { stiffness: 120, damping: 26 })

  return (
    <section id="como-funciona" className="mx-auto max-w-5xl scroll-mt-20 px-6 pb-24 md:pb-32">
      <Reveal className="mb-14 max-w-lg">
        <h2 className="font-editorial text-3xl tracking-[-0.03em] md:text-4xl">{t('stepsTitle')}</h2>
        <p className="mt-3 text-[15px] text-muted-foreground">{t('stepsSubtitle')}</p>
      </Reveal>

      <div ref={ref} className="relative grid gap-12 md:grid-cols-3 md:gap-8">
        {/* Progress rail: fills as the section scrolls through the viewport */}
        <div aria-hidden className="absolute left-5 top-5 hidden h-px w-[calc(100%-2.5rem)] bg-border md:block">
          <m.div className="h-full origin-left bg-brand" style={{ scaleX: line }} />
        </div>
        <div aria-hidden className="absolute left-5 top-5 h-[calc(100%-2.5rem)] w-px bg-border md:hidden">
          <m.div className="h-full w-full origin-top bg-brand" style={{ scaleY: line }} />
        </div>

        {STEPS.map(({ key, icon }, i) => (
          <Step key={key} index={i} icon={icon} progress={line} title={t(`${key}Title`)} body={t(`${key}Body`, { count: TEMPLATE_COUNT })} />
        ))}
      </div>
    </section>
  )
}
