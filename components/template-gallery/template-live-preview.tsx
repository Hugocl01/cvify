'use client'

import { useEffect, useRef, useState } from 'react'
import { useInView } from 'motion/react'
import { Skeleton } from '@/components/ui/skeleton'
import { templateComponents } from '@/components/resume/templates'
import { coverLetterTemplateComponents } from '@/components/cover-letter/templates'
import { PAGE_WIDTH_PX, PAGE_HEIGHT_PX } from '@/components/resume/templates/shared'
import { defaultResumeSettings } from '@/lib/document-normalize'
import type { ResumeData, TemplateType } from '@/types/resume'
import type { CoverLetterData } from '@/types/cover-letter'

type Props = (
  | { kind: 'resume'; id: TemplateType; color: string; data: ResumeData; language: 'es' | 'en' }
  | { kind: 'cover-letter'; id: TemplateType; color: string; data: CoverLetterData; language: 'es' | 'en' }
) & {
  /** Keep the template mounted once it has been near the viewport (default). Pass false to unmount it again when it scrolls away, for long strips like the landing marquee. */
  once?: boolean
}

/**
 * The real template component, scaled down to the top of an A4 page. Only mounts once it
 * scrolls near the viewport — 24 full templates at once would be heavy and most are off-screen.
 */
export function TemplateLivePreview(props: Props) {
  const wrapperRef = useRef<HTMLDivElement>(null)
  const near = useInView(wrapperRef, { once: props.once ?? true, margin: '300px' })
  const [width, setWidth] = useState(0)

  useEffect(() => {
    const el = wrapperRef.current
    if (!el) return
    const update = () => setWidth(el.clientWidth)
    update()
    const observer = new ResizeObserver(update)
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  const settings = { ...defaultResumeSettings, template: props.id, primaryColor: props.color, contentLanguage: props.language }
  const scale = width / PAGE_WIDTH_PX

  return (
    <div ref={wrapperRef} className="relative h-full w-full overflow-hidden rounded-lg bg-white shadow-sm ring-1 ring-black/5" aria-hidden inert>
      {/* Sits under the template (which paints its own white page over it) so the page area shimmers while the template's code chunk loads, rather than showing a blank sheet. The paper is white in both themes, hence the fixed greys. */}
      <Skeleton className="absolute inset-0 rounded-none [background-image:linear-gradient(90deg,#f3f4f6_30%,#e5e7eb_50%,#f3f4f6_70%)]" />
      {near && width > 0 && (
        <div
          className="pointer-events-none absolute left-0 top-0 origin-top-left select-none"
          style={{ width: PAGE_WIDTH_PX, height: PAGE_HEIGHT_PX, transform: `scale(${scale})` }}
        >
          {props.kind === 'resume' ? (
            (() => {
              const Template = templateComponents[props.id]
              return <Template data={props.data} settings={settings} />
            })()
          ) : (
            (() => {
              const Template = coverLetterTemplateComponents[props.id]
              return <Template data={props.data} settings={settings} />
            })()
          )}
        </div>
      )}
    </div>
  )
}
