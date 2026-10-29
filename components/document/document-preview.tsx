'use client'

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ComponentType, type ReactNode } from 'react'
import { toast } from 'sonner'
import { AnimatePresence, m } from 'motion/react'
import { useTranslations } from 'next-intl'
import { PAGE_WIDTH_PX, PAGE_HEIGHT_PX } from '@/components/resume/templates/shared'

interface BaseSettings {
  template: string
  primaryColor: string
  fontScale: number
  lineHeight: number
  /** Percentage scale for every spacing utility inside the template (100 = as designed). */
  spacing?: number
}

interface DocumentPreviewProps<TData, TSettings extends BaseSettings> {
  data: TData
  settings: TSettings
  TemplateComponent: ComponentType<{ data: TData; settings: TSettings }>
  /** Bumped by the parent to request an auto-fit-to-one-page pass */
  fitNonce?: number
  onFit?: (settings: Partial<TSettings>) => void
  /** Section headings, exactly as the template renders them, whose section must start on a new page. */
  breakBefore?: string[]
}

/**
 * The block that holds a section, found by its rendered heading rather than by template-specific
 * markup, so this works for every template without each one having to opt in.
 */
function findSectionBlock(root: HTMLElement, headingText: string): HTMLElement | null {
  const wanted = headingText.trim().toLowerCase()
  const sameText = (el: Element) => el.textContent?.trim().toLowerCase() === wanted

  for (const candidate of root.querySelectorAll<HTMLElement>('h1,h2,h3,h4,h5,h6,p,span,div')) {
    if (!sameText(candidate)) continue
    // Documents order ancestors first: a wrapper around just the heading matches before it does, and
    // headings often hold a decorative child (a colour bar, an icon), so descend to the innermost match.
    let heading: HTMLElement = candidate
    while (heading.children.length === 1 && sameText(heading.children[0])) heading = heading.children[0] as HTMLElement
    return heading.parentElement
  }
  return null
}

/**
 * For each heading that must start a page, how much space to insert above its block so it lands
 * on the next page boundary. Computed in document order, accumulating the shift from earlier breaks.
 */
function computeBreakPads(root: HTMLElement, headings: string[]): Record<string, number> {
  const rootTop = root.getBoundingClientRect().top
  const found = headings
    .map((heading) => {
      const block = findSectionBlock(root, heading)
      return block ? { heading, top: block.getBoundingClientRect().top - rootTop } : null
    })
    .filter((entry): entry is { heading: string; top: number } => entry !== null)
    .sort((a, b) => a.top - b.top)

  const pads: Record<string, number> = {}
  let shift = 0
  for (const { heading, top } of found) {
    const position = (top + shift) % PAGE_HEIGHT_PX
    // Already at (or within a hair of) the top of a page: nothing to insert.
    if (position < 8 || position > PAGE_HEIGHT_PX - 8) continue
    const pad = Math.ceil(PAGE_HEIGHT_PX - position)
    pads[heading] = pad
    shift += pad
  }
  return pads
}

/** Wraps one rendered copy of the template: applies the spacing scale and the manual page-break gaps. */
function TemplateFrame({ children, spacing, pads }: { children: ReactNode; spacing?: number; pads: Record<string, number> }) {
  const ref = useRef<HTMLDivElement>(null)
  const padsKey = JSON.stringify(pads)

  useLayoutEffect(() => {
    const root = ref.current
    if (!root) return
    const targets = JSON.parse(padsKey) as Record<string, number>
    let applied = new Map<HTMLElement, number>()

    // Idempotent on purpose: it runs from a ResizeObserver (templates load lazily), and
    // changing a margin resizes the root, so it must not fight itself.
    const apply = () => {
      const next = new Map<HTMLElement, number>()
      for (const [heading, pad] of Object.entries(targets)) {
        const block = findSectionBlock(root, heading)
        if (block && pad > 0) next.set(block, pad)
      }
      applied.forEach((_, block) => {
        if (!next.has(block)) block.style.marginTop = ''
      })
      next.forEach((pad, block) => {
        if (block.style.marginTop !== `${pad}px`) block.style.marginTop = `${pad}px`
      })
      applied = next
    }

    apply()
    const observer = new ResizeObserver(apply)
    observer.observe(root)
    return () => {
      observer.disconnect()
      applied.forEach((_, block) => {
        block.style.marginTop = ''
      })
    }
  }, [padsKey])

  const style: CSSProperties | undefined =
    spacing && spacing !== 100 ? ({ '--spacing': `${(0.25 * spacing) / 100}rem` } as CSSProperties) : undefined
  return (
    <div ref={ref} style={style}>
      {children}
    </div>
  )
}

/**
 * Paginates, measures and scales a rendered document (a CV or a cover
 * letter) to A4 pages, and renders the off-screen copies the PDF export
 * captures. Generic over `TemplateComponent` so both document kinds share
 * this — auto-fit/measuring is genuinely agnostic to what's being rendered,
 * and duplicating it would double the surface area of an already-fiddly piece
 * of code (see git history for how many bugs this logic has had).
 */
export function DocumentPreview<TData, TSettings extends BaseSettings>({
  data,
  settings,
  TemplateComponent,
  fitNonce,
  onFit,
  breakBefore,
}: DocumentPreviewProps<TData, TSettings>) {
  const t = useTranslations('editor.builder')
  const shadow = `0 20px 45px -20px ${settings.primaryColor}45, 0 8px 20px -10px ${settings.primaryColor}30`

  const measureRef = useRef<HTMLDivElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const [contentHeight, setContentHeight] = useState(PAGE_HEIGHT_PX)
  const [pads, setPads] = useState<Record<string, number>>({})
  const breakKey = (breakBefore ?? []).join('\u0000')
  const [containerWidth, setContainerWidth] = useState(PAGE_WIDTH_PX)

  // Measure the full, unclipped content height to know how many A4 pages it needs
  useLayoutEffect(() => {
    const el = measureRef.current
    if (!el) return
    const headings = breakKey ? breakKey.split('\u0000') : []
    const update = () => {
      // This copy is never padded, so its height is the content's natural height.
      setContentHeight(el.scrollHeight)
      const next = headings.length > 0 ? computeBreakPads(el, headings) : {}
      setPads((prev) => (JSON.stringify(prev) === JSON.stringify(next) ? prev : next))
    }
    update()
    const observer = new ResizeObserver(update)
    observer.observe(el)
    return () => observer.disconnect()
  }, [data, settings, breakKey])

  // Track available width so pages scale down to fit the panel
  useLayoutEffect(() => {
    const el = containerRef.current
    if (!el) return
    const update = () => setContainerWidth(el.clientWidth)
    update()
    const observer = new ResizeObserver(update)
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  // Auto-fit to one A4 page: while a fit request is active, step font scale / line
  // height down one notch per render until the content fits or hits the floor.
  const fittingNonce = useRef(0)
  useEffect(() => {
    if (fitNonce && fitNonce !== fittingNonce.current) fittingNonce.current = fitNonce
  }, [fitNonce])
  useEffect(() => {
    if (!fittingNonce.current || !onFit) return
    const el = measureRef.current
    if (!el) return

    if (el.scrollHeight <= PAGE_HEIGHT_PX * 0.98) {
      fittingNonce.current = 0
      toast.success(t('fitSuccess'))
      return
    }

    // Alternate: trim spacing first (less noticeable), then font size.
    if (settings.lineHeight > 1.25) {
      onFit({ lineHeight: Math.round((settings.lineHeight - 0.05) * 20) / 20 } as Partial<TSettings>)
    } else if (settings.fontScale > 70) {
      onFit({ fontScale: settings.fontScale - 5 } as Partial<TSettings>)
    } else {
      fittingNonce.current = 0
      toast.warning(t('fitLimitReached'))
    }
  })

  const totalPad = Object.values(pads).reduce((sum, pad) => sum + pad, 0)
  const pageCount = Math.max(1, Math.ceil((contentHeight + totalPad) / PAGE_HEIGHT_PX))
  const scale = containerWidth > 0 ? containerWidth / PAGE_WIDTH_PX : 1
  const scaledWidth = PAGE_WIDTH_PX * scale
  const scaledHeight = PAGE_HEIGHT_PX * scale
  const pages = Array.from({ length: pageCount }, (_, i) => i)

  return (
    <div ref={containerRef} className="w-full">
      {/* Hidden, unclipped copy used only to measure total content height */}
      <div
        ref={measureRef}
        aria-hidden
        // inert: these off-screen copies contain the template's links, which must not be reachable with Tab.
        inert
        style={{ position: 'absolute', visibility: 'hidden', pointerEvents: 'none', left: -9999, top: 0, width: PAGE_WIDTH_PX }}
      >
        <TemplateFrame spacing={settings.spacing} pads={{}}>
          <TemplateComponent data={data} settings={settings} />
        </TemplateFrame>
      </div>

      {/* Off-screen native-size A4 pages — the only thing the PDF export captures.
          position:fixed keeps them out of layout (no phantom scrollbar) while still
          rendered; no visibility:hidden / opacity:0, which the screenshot library
          copies onto every cloned node and would export a blank page. */}
      <div aria-hidden inert style={{ position: 'fixed', pointerEvents: 'none', left: -99999, top: 0 }}>
        {pages.map((i) => (
          <div
            key={i}
            className="resume-page-export bg-white"
            style={{ width: PAGE_WIDTH_PX, height: PAGE_HEIGHT_PX, overflow: 'hidden' }}
          >
            <div style={{ width: PAGE_WIDTH_PX, marginTop: -i * PAGE_HEIGHT_PX }}>
              <TemplateFrame spacing={settings.spacing} pads={pads}>
                <TemplateComponent data={data} settings={settings} />
              </TemplateFrame>
            </div>
          </div>
        ))}
      </div>

      {/* Visible pages, scaled to fit the panel */}
      <AnimatePresence mode="wait" initial={false}>
      <m.div
        key={settings.template}
        initial={{ opacity: 0, y: 14, scale: 0.985 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: -8, scale: 0.992, transition: { duration: 0.14 } }}
        transition={{ duration: 0.34, ease: [0.16, 1, 0.3, 1] }}
        className="resume-pages flex flex-col items-center gap-6"
      >
        {pages.map((i) => (
          <div key={i} className="resume-page-wrapper flex flex-col items-center">
            <div
              className="resume-page relative overflow-hidden rounded-sm border bg-white transition-shadow duration-300"
              style={{ width: scaledWidth, height: scaledHeight, boxShadow: shadow }}
            >
              <div
                style={{
                  width: PAGE_WIDTH_PX,
                  height: PAGE_HEIGHT_PX,
                  transform: `scale(${scale})`,
                  transformOrigin: 'top left',
                  overflow: 'hidden',
                }}
              >
                <div style={{ width: PAGE_WIDTH_PX, marginTop: -i * PAGE_HEIGHT_PX }}>
                  <TemplateFrame spacing={settings.spacing} pads={pads}>
                    <TemplateComponent data={data} settings={settings} />
                  </TemplateFrame>
                </div>
              </div>
            </div>
            <span className="no-print text-xs text-muted-foreground mt-2">
              {t('pageIndicator', { current: i + 1, total: pageCount })}
            </span>
          </div>
        ))}
      </m.div>
      </AnimatePresence>
    </div>
  )
}
