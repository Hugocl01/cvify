'use client'

import { useId, useRef, useState, type KeyboardEvent } from 'react'
import { useTranslations } from 'next-intl'
import { AnimatePresence, m } from 'motion/react'
import { Reveal } from '@/components/motion/reveal'
import { cn } from '@/lib/utils'

const SCENES = ['editor', 'gallery', 'applications'] as const
type Scene = (typeof SCENES)[number]

/**
 * Real screenshots of the app (see scripts/capture-screenshots.mjs), in a light and a dark version so the
 * picture matches the page theme. Tabs switch between the three main screens with a crossfade.
 */
export function ProductShowcase() {
  const t = useTranslations('landing')
  const [scene, setScene] = useState<Scene>('editor')
  const group = useId()
  const tabs = useRef<(HTMLButtonElement | null)[]>([])

  const move = (event: KeyboardEvent, index: number) => {
    const next = event.key === 'ArrowRight' ? (index + 1) % SCENES.length : event.key === 'ArrowLeft' ? (index - 1 + SCENES.length) % SCENES.length : -1
    if (next < 0) return
    event.preventDefault()
    setScene(SCENES[next])
    tabs.current[next]?.focus()
  }

  return (
    <section className="mx-auto max-w-5xl px-6 pb-24 pt-16 md:pb-32 md:pt-24">
      <Reveal className="mb-8 max-w-lg">
        <h2 className="font-editorial text-3xl tracking-[-0.03em] md:text-4xl">{t('productTitle')}</h2>
        <p className="mt-3 text-[15px] text-muted-foreground">{t('productSubtitle')}</p>
      </Reveal>

      <Reveal y={36}>
        <div role="tablist" aria-label={t('productTitle')} className="mb-4 flex gap-1.5">
          {SCENES.map((id, index) => (
            <button
              key={id}
              ref={(el) => {
                tabs.current[index] = el
              }}
              type="button"
              role="tab"
              id={`${group}-tab-${id}`}
              aria-selected={scene === id}
              aria-controls={`${group}-panel`}
              tabIndex={scene === id ? 0 : -1}
              onClick={() => setScene(id)}
              onKeyDown={(event) => move(event, index)}
              className={cn(
                'relative rounded-full px-4 py-1.5 text-[13px] font-medium transition-colors active:scale-[0.97]',
                scene === id ? 'text-background' : 'text-muted-foreground hover:text-foreground',
              )}
            >
              {scene === id && (
                <m.span layoutId={`${group}-pill`} className="absolute inset-0 rounded-full bg-foreground" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />
              )}
              <span className="relative">{t(`product.${id}.tab`)}</span>
            </button>
          ))}
        </div>

        <div
          role="tabpanel"
          id={`${group}-panel`}
          aria-labelledby={`${group}-tab-${scene}`}
          className="overflow-hidden rounded-2xl border bg-card shadow-[var(--shadow-lift-hover)]"
        >
          <div className="flex items-center gap-1.5 border-b bg-muted/60 px-4 py-3" aria-hidden>
            <span className="size-2.5 rounded-full bg-foreground/15" />
            <span className="size-2.5 rounded-full bg-foreground/15" />
            <span className="size-2.5 rounded-full bg-foreground/15" />
          </div>
          <div className="relative aspect-[1280/800] bg-muted/30">
            <AnimatePresence mode="wait" initial={false}>
              <m.div
                key={scene}
                initial={{ opacity: 0, scale: 0.985 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                className="absolute inset-0"
              >
                {(['light', 'dark'] as const).map((theme) => (
                  <img
                    key={theme}
                    src={`/screens/${scene}-${theme}.webp`}
                    alt={theme === 'light' ? t(`product.${scene}.alt`) : ''}
                    aria-hidden={theme === 'dark' || undefined}
                    width={1280}
                    height={800}
                    loading="lazy"
                    decoding="async"
                    className={cn('size-full object-cover object-top', theme === 'light' ? 'dark:hidden' : 'hidden dark:block')}
                  />
                ))}
              </m.div>
            </AnimatePresence>
          </div>
        </div>
      </Reveal>
    </section>
  )
}
