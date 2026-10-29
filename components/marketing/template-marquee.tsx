'use client'

import { Link } from '@/i18n/routing'
import { TemplateLivePreview } from '@/components/template-gallery/template-live-preview'
import { useShowcaseData } from './use-showcase-data'
import type { TemplateType } from '@/types/resume'

const PALETTE = ['#0A66C2', '#1e293b', '#059669', '#B45309', '#dc2626', '#7c3aed', '#0891b2', '#db2777']

const colorFor = (index: number) => PALETTE[index % PALETTE.length]

/**
 * Infinite strip of real templates filled with sample data. Cards unmount again when they scroll far away
 * (`once={false}`), so only the handful near the screen are ever rendered, not all 2 x 28.
 */
export function TemplateMarqueeRow({
  ids,
  offset,
  reverse,
  duration,
  names,
}: {
  ids: TemplateType[]
  offset: number
  reverse?: boolean
  duration: number
  names: Record<string, string>
}) {
  const { resume, locale } = useShowcaseData()
  // The track holds the set twice; translating by -50% lands exactly on the second copy.
  const items = [...ids, ...ids]
  return (
    <div className="marquee overflow-hidden [mask-image:linear-gradient(90deg,transparent,#000_12%,#000_88%,transparent)]">
      <div
        className={`marquee-track flex w-max gap-5 py-3 ${reverse ? 'marquee-reverse' : ''}`}
        style={{ ['--marquee-duration' as string]: `${duration}s` }}
      >
        {items.map((id, i) => {
          const duplicate = i >= ids.length
          return (
            // Not one big <Link>: the live templates contain their own links (website, LinkedIn…) and an <a> can't nest in an <a>.
            // The link is a sibling stretched over the card instead.
            <div
              key={`${id}-${i}`}
              aria-hidden={duplicate || undefined}
              className="group relative flex w-40 shrink-0 flex-col gap-2.5 rounded-2xl border bg-card p-2.5 shadow-[var(--shadow-lift)] transition-all duration-300 hover:-translate-y-1.5 hover:shadow-[var(--shadow-lift-hover)] has-[a:focus-visible]:ring-2 has-[a:focus-visible]:ring-ring"
            >
              <div className="aspect-[210/297] w-full overflow-hidden rounded-lg bg-muted/60 transition-transform duration-500 ease-[var(--ease-out-expo)] group-hover:scale-[1.03]">
                <TemplateLivePreview kind="resume" id={id} color={colorFor(i + offset)} data={resume} language={locale} once={false} />
              </div>
              <span className="px-0.5 text-center text-[11.5px] text-muted-foreground transition-colors group-hover:text-foreground">{names[id]}</span>
              <Link href="/templates" tabIndex={duplicate ? -1 : undefined} className="absolute inset-0 rounded-2xl outline-none">
                <span className="sr-only">{names[id]}</span>
              </Link>
            </div>
          )
        })}
      </div>
    </div>
  )
}
