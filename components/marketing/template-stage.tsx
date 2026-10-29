'use client'

import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, m, useInView, useReducedMotion, useScroll, useTransform } from 'motion/react'
import { ArrowRight } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { Link } from '@/i18n/routing'
import { Tilt } from '@/components/motion/tilt'
import { TemplateLivePreview } from '@/components/template-gallery/template-live-preview'
import { useShowcaseData } from './use-showcase-data'
import { cn } from '@/lib/utils'
import type { TemplateType } from '@/types/resume'

const COLORS = ['#0A66C2', '#059669', '#B45309', '#7c3aed', '#dc2626']
const INTERVAL_MS = 4800

interface StageItem {
  id: TemplateType
  name: string
  description: string
}

/**
 * Featured template: a resume and its matching cover letter, tilting toward the cursor and drifting at
 * different speeds on scroll. The list on the left switches the template (on hover, focus or tap); until the
 * visitor touches it, it advances by itself while it is on screen.
 */
export function TemplateStage({ items }: { items: StageItem[] }) {
  const t = useTranslations('landing')
  const { resume, letter, locale } = useShowcaseData()
  const reduce = useReducedMotion()
  const [index, setIndex] = useState(0)
  const [picked, setPicked] = useState<string | null>(null)
  const [manual, setManual] = useState(false)

  const rootRef = useRef<HTMLDivElement>(null)
  const inView = useInView(rootRef, { margin: '-80px' })
  const { scrollYProgress } = useScroll({ target: rootRef, offset: ['start end', 'end start'] })
  const frontY = useTransform(scrollYProgress, [0, 1], reduce ? [0, 0] : [28, -28])
  const backY = useTransform(scrollYProgress, [0, 1], reduce ? [0, 0] : [-36, 36])

  const autoplay = !manual && inView && !reduce

  useEffect(() => {
    if (!autoplay) return
    const timer = window.setTimeout(() => {
      setIndex((current) => (current + 1) % items.length)
    }, INTERVAL_MS)
    return () => window.clearTimeout(timer)
  }, [autoplay, index, items.length])

  // The accent colour follows the template until the visitor picks one themselves.
  const color = picked ?? COLORS[index % COLORS.length]

  const select = (next: number) => {
    setManual(true)
    setIndex(next)
  }

  const active = items[index]
  const pageMotion = {
    initial: { opacity: 0, y: 28, scale: 0.97, filter: 'blur(6px)' },
    animate: { opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' },
    exit: { opacity: 0, y: -18, scale: 0.98, filter: 'blur(4px)', transition: { duration: 0.25 } },
    transition: { duration: 0.6, ease: [0.16, 1, 0.3, 1] as const },
  }

  return (
    <div ref={rootRef} role="group" aria-label={t('stageLabel')} className="mx-auto grid max-w-5xl items-center gap-10 px-6 pb-14 md:grid-cols-[0.85fr_1.15fr] md:gap-8 md:pb-20">
      <div>
        <ul className="space-y-1">
          {items.map((item, i) => {
            const selected = i === index
            return (
              <li key={item.id}>
                <button
                  type="button"
                  aria-pressed={selected}
                  onPointerEnter={(e) => e.pointerType === 'mouse' && select(i)}
                  onFocus={() => select(i)}
                  onClick={() => select(i)}
                  className={cn(
                    'group relative w-full overflow-hidden rounded-xl px-4 py-3 text-left transition-colors',
                    selected ? 'bg-card shadow-[var(--shadow-lift)] ring-1 ring-border' : 'hover:bg-muted/60',
                  )}
                >
                  <span className={cn('block text-[14px] font-medium tracking-tight transition-colors', !selected && 'text-foreground/70 group-hover:text-foreground')}>
                    {item.name}
                  </span>
                  <AnimatePresence initial={false}>
                    {selected && (
                      <m.span
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                        className="block overflow-hidden text-xs leading-relaxed text-muted-foreground"
                      >
                        <span className="block pt-1">{item.description}</span>
                      </m.span>
                    )}
                  </AnimatePresence>
                  {selected && autoplay && (
                    <m.span
                      key={`progress-${index}`}
                      aria-hidden
                      initial={{ scaleX: 0 }}
                      animate={{ scaleX: 1 }}
                      transition={{ duration: INTERVAL_MS / 1000, ease: 'linear' }}
                      className="absolute inset-x-0 bottom-0 h-0.5 origin-left bg-brand"
                    />
                  )}
                </button>
              </li>
            )
          })}
        </ul>

        <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-3 px-1">
          <div className="flex items-center gap-1.5" role="group" aria-label={t('stageColors')}>
            {COLORS.map((c, i) => (
              <button
                key={c}
                type="button"
                aria-label={t('stageColor', { n: i + 1 })}
                aria-pressed={color === c}
                onClick={() => {
                  setManual(true)
                  setPicked(c)
                }}
                style={{ backgroundColor: c }}
                className={cn(
                  'size-5 rounded-full ring-offset-2 ring-offset-background transition-transform hover:scale-110 active:scale-90',
                  color === c && 'ring-2 ring-foreground/70',
                )}
              />
            ))}
          </div>
          <Link href="/templates" className="group inline-flex items-center gap-1.5 text-[13px] font-medium hover:text-brand">
            {t('stageCta')}
            <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-1" />
          </Link>
        </div>
      </div>

      <Tilt max={5} className="mx-auto w-full max-w-[500px]">
        <div className="relative aspect-[500/450]" aria-hidden>
          <div aria-hidden className="pointer-events-none absolute inset-6 -z-10 rounded-full blur-3xl transition-colors duration-700" style={{ backgroundColor: `${color}26` }} />

          <div className="absolute right-[1%] top-0 w-[50%] rotate-[5deg]">
            <m.div style={{ y: backY }}>
              <AnimatePresence initial={false} mode="popLayout">
                <m.div key={active.id} {...pageMotion} className="aspect-[210/297] rounded-lg shadow-[var(--shadow-lift-hover)]">
                  <TemplateLivePreview kind="cover-letter" id={active.id} color={color} data={letter} language={locale} />
                </m.div>
              </AnimatePresence>
            </m.div>
          </div>

          <div className="absolute left-[2%] top-[6%] z-10 w-[56%] -rotate-3">
            <m.div style={{ y: frontY }}>
              <AnimatePresence initial={false} mode="popLayout">
                <m.div key={active.id} {...pageMotion} className="aspect-[210/297] rounded-lg shadow-[var(--shadow-lift-hover)]">
                  <TemplateLivePreview kind="resume" id={active.id} color={color} data={resume} language={locale} />
                </m.div>
              </AnimatePresence>
            </m.div>
          </div>
        </div>
      </Tilt>
    </div>
  )
}
