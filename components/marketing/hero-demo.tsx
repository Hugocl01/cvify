'use client'

import { useEffect, useState } from 'react'
import { m, useMotionValue, useReducedMotion, useSpring, useTransform } from 'motion/react'
import { FileCheck2, Ruler } from 'lucide-react'
import { useTranslations } from 'next-intl'

const COLORS = ['#0A66C2', '#059669', '#B45309', '#7c3aed']

/**
 * Looping product demo for the hero: someone "types" a name and a title on the left
 * while a miniature A4 page updates on the right, and the accent colour switches with
 * each profile. It's a schematic, not a screenshot, so it never goes stale as templates
 * change — and it explains the app's core promise (live preview) without a word of copy.
 */
export function HeroDemo() {
  const t = useTranslations('landing')
  const reduce = useReducedMotion()
  const names = t.raw('demoNames') as string[]
  const roles = t.raw('demoRoles') as string[]

  const [index, setIndex] = useState(0)
  const [typed, setTyped] = useState(names[0].length)

  const full = names[index].length
  const count = names.length

  // Types the current name one character at a time, holds it, then moves to the next profile.
  // Depends on lengths rather than the (re-created) arrays so typing doesn't restart itself.
  useEffect(() => {
    if (reduce) return
    let char = 0
    let timer: ReturnType<typeof setTimeout>

    const type = () => {
      char += 1
      setTyped(char)
      if (char < full) {
        timer = setTimeout(type, 70)
      } else {
        timer = setTimeout(() => {
          setTyped(0)
          setIndex((i) => (i + 1) % count)
        }, 2600)
      }
    }
    timer = setTimeout(type, 450)
    return () => clearTimeout(timer)
  }, [index, full, count, reduce])

  const color = COLORS[index % COLORS.length]
  const name = names[index].slice(0, typed)
  const role = typed >= names[index].length ? roles[index] : roles[index].slice(0, Math.max(0, typed - 3))

  // Pointer parallax: the window and the floating chips drift at different depths.
  const px = useMotionValue(0)
  const py = useMotionValue(0)
  const spring = { stiffness: 90, damping: 18 }
  const winX = useSpring(useTransform(px, [-1, 1], [-8, 8]), spring)
  const winY = useSpring(useTransform(py, [-1, 1], [-6, 6]), spring)
  const chipX = useSpring(useTransform(px, [-1, 1], [16, -16]), spring)
  const chipY = useSpring(useTransform(py, [-1, 1], [12, -12]), spring)

  return (
    <div
      className="relative mx-auto w-full max-w-md select-none"
      onPointerMove={(e) => {
        if (reduce) return
        const r = e.currentTarget.getBoundingClientRect()
        px.set(((e.clientX - r.left) / r.width) * 2 - 1)
        py.set(((e.clientY - r.top) / r.height) * 2 - 1)
      }}
      onPointerLeave={() => {
        px.set(0)
        py.set(0)
      }}
    >
      <div
        aria-hidden
        className="absolute -inset-8 -z-10 rounded-full opacity-60 blur-3xl transition-colors duration-1000"
        style={{ background: `radial-gradient(closest-side, ${color}40, transparent)` }}
      />

      <m.div
        style={{ x: winX, y: winY }}
        initial={{ opacity: 0, y: 40, rotateX: 12 }}
        animate={{ opacity: 1, y: 0, rotateX: 0 }}
        transition={{ duration: 1, ease: [0.16, 1, 0.3, 1], delay: 0.25 }}
        className="overflow-hidden rounded-2xl border bg-card shadow-[var(--shadow-lift-hover)]"
        role="img"
        aria-label={t('demoLive')}
      >
        <div className="flex items-center gap-1.5 border-b bg-muted/60 px-3.5 py-2.5">
          <span className="size-2.5 rounded-full bg-foreground/15" />
          <span className="size-2.5 rounded-full bg-foreground/15" />
          <span className="size-2.5 rounded-full bg-foreground/15" />
          <span className="ml-3 flex items-center gap-1.5 text-[11px] text-muted-foreground">
            <span className="relative flex size-1.5">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-500 opacity-60" />
              <span className="relative inline-flex size-1.5 rounded-full bg-emerald-500" />
            </span>
            {t('demoLive')}
          </span>
        </div>

        <div className="grid grid-cols-[0.9fr_1.1fr] gap-4 p-4">
          {/* Fake form */}
          <div className="space-y-3.5">
            {[
              { label: t('demoFieldName'), value: name },
              { label: t('demoFieldRole'), value: role },
            ].map((field) => (
              <div key={field.label}>
                <p className="mb-1 text-[10px] font-medium text-muted-foreground">{field.label}</p>
                <div className="flex h-8 items-center rounded-md border bg-background px-2 text-[11px]">
                  <span className="truncate">{field.value}</span>
                  <span className="ml-px h-3.5 w-px animate-pulse bg-foreground/70" />
                </div>
              </div>
            ))}
            <div>
              <div className="flex gap-1.5">
                {COLORS.map((c, i) => (
                  <span key={c} className="relative size-5 rounded-full" style={{ backgroundColor: c }}>
                    {i === index % COLORS.length && (
                      <m.span
                        layoutId="demo-ring"
                        className="absolute -inset-1 rounded-full border-2"
                        style={{ borderColor: c }}
                        transition={{ type: 'spring', stiffness: 380, damping: 28 }}
                      />
                    )}
                  </span>
                ))}
              </div>
            </div>
            <div className="space-y-1.5 pt-1">
              {[100, 82, 91, 60].map((w, i) => (
                <div key={i} className="h-1.5 rounded-full bg-foreground/8" style={{ width: `${w}%` }} />
              ))}
            </div>
          </div>

          {/* Miniature A4 page */}
          <div className="relative aspect-[210/297] overflow-hidden rounded-[5px] border bg-white shadow-sm">
            <div className="h-[22%] px-2.5 pt-2.5 transition-colors duration-700" style={{ backgroundColor: color }}>
              <p className="truncate text-[9px] font-semibold leading-tight text-white">{name || ' '}</p>
              <p className="mt-0.5 truncate text-[6.5px] text-white">{role || ' '}</p>
            </div>
            <div className="space-y-2.5 p-2.5">
              {[0, 1, 2].map((block) => (
                <div key={block} className="space-y-1">
                  <div className="h-[3px] w-1/3 rounded-full transition-colors duration-700" style={{ backgroundColor: color }} />
                  {[100, 88, 70].map((w, i) => (
                    <m.div
                      key={i}
                      className="h-[3px] rounded-full bg-neutral-200"
                      initial={{ width: 0 }}
                      animate={{ width: `${w}%` }}
                      transition={{ duration: 0.8, delay: 0.7 + block * 0.15 + i * 0.07, ease: [0.16, 1, 0.3, 1] }}
                    />
                  ))}
                </div>
              ))}
            </div>
          </div>
        </div>
      </m.div>

      <m.div style={{ x: chipX, y: chipY }} className="pointer-events-none absolute -right-3 -top-4 md:-right-8">
        <m.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={reduce ? { opacity: 1, scale: 1 } : { opacity: 1, scale: 1, y: [0, -7, 0] }}
          transition={{ opacity: { delay: 1, duration: 0.5 }, scale: { delay: 1, type: 'spring' }, y: { duration: 5, repeat: Infinity, ease: 'easeInOut' } }}
          className="flex items-center gap-1.5 rounded-full border bg-card px-3 py-1.5 text-[11px] font-medium shadow-[var(--shadow-lift)]"
        >
          <FileCheck2 className="size-3.5 text-emerald-600" />
          {t('demoChipPdf')}
        </m.div>
      </m.div>
      <m.div style={{ x: chipX, y: chipY }} className="pointer-events-none absolute -bottom-4 -left-3 md:-left-8">
        <m.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={reduce ? { opacity: 1, scale: 1 } : { opacity: 1, scale: 1, y: [0, 7, 0] }}
          transition={{ opacity: { delay: 1.2, duration: 0.5 }, scale: { delay: 1.2, type: 'spring' }, y: { duration: 6, repeat: Infinity, ease: 'easeInOut' } }}
          className="flex items-center gap-1.5 rounded-full border bg-card px-3 py-1.5 text-[11px] font-medium shadow-[var(--shadow-lift)]"
        >
          <Ruler className="size-3.5 text-brand" />
          {t('demoChipA4')}
        </m.div>
      </m.div>
    </div>
  )
}
