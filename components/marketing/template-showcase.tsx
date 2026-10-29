import { useTranslations } from 'next-intl'
import { ArrowRight } from 'lucide-react'
import { Link } from '@/i18n/routing'
import { TemplateThumb } from '@/components/template-gallery/template-thumb'
import { TEMPLATE_COUNT, TEMPLATE_IDS } from '@/lib/template-registry'
import { Reveal } from '@/components/motion/reveal'
import { MarqueeToggle } from './marquee-toggle'
import type { TemplateType } from '@/types/resume'

const PALETTE = ['#0A66C2', '#1e293b', '#059669', '#B45309', '#dc2626', '#7c3aed', '#0891b2', '#db2777']

const colorFor = (index: number) => PALETTE[index % PALETTE.length]

function MarqueeRow({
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
            <Link
              key={`${id}-${i}`}
              href="/templates"
              aria-hidden={duplicate || undefined}
              tabIndex={duplicate ? -1 : undefined}
              className="group flex shrink-0 flex-col items-center gap-3 rounded-2xl border bg-card px-5 pb-3 pt-5 shadow-[var(--shadow-lift)] transition-all duration-300 hover:-translate-y-1.5 hover:shadow-[var(--shadow-lift-hover)]"
            >
              <div className="grid h-32 w-24 place-items-center">
                <div className="scale-[1.95] transition-transform duration-500 ease-[var(--ease-out-expo)] group-hover:scale-[2.15] group-hover:-rotate-3">
                  <TemplateThumb id={id} color={colorFor(i + offset)} />
                </div>
              </div>
              <span className="text-[11.5px] text-muted-foreground transition-colors group-hover:text-foreground">{names[id]}</span>
            </Link>
          )
        })}
      </div>
    </div>
  )
}

export function TemplateShowcase() {
  const t = useTranslations('landing')
  const tSettings = useTranslations('editor.settings')

  const names = Object.fromEntries(TEMPLATE_IDS.map((id) => [id, tSettings(`templates.${id}.name`)]))
  const half = Math.ceil(TEMPLATE_IDS.length / 2)

  return (
    <section className="pb-24 md:pb-32">
      <Reveal className="mx-auto mb-10 flex max-w-5xl flex-wrap items-end justify-between gap-4 px-6">
        <div className="max-w-lg">
          <h2 className="font-editorial text-3xl tracking-[-0.03em] md:text-4xl">{t('showcaseTitle', { count: TEMPLATE_COUNT })}</h2>
          <p className="mt-3 text-[15px] text-muted-foreground">{t('showcaseSubtitle')}</p>
        </div>
        <Link href="/templates" className="group inline-flex items-center gap-1.5 text-[13px] font-medium hover:text-brand">
          {t('showcaseCta')}
          <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-1" />
        </Link>
      </Reveal>

      <Reveal y={40} className="space-y-2" id="template-marquee">
        <MarqueeRow ids={TEMPLATE_IDS.slice(0, half)} offset={0} duration={70} names={names} />
        <MarqueeRow ids={TEMPLATE_IDS.slice(half)} offset={3} reverse duration={80} names={names} />
      </Reveal>
      <div className="mx-auto mt-4 flex max-w-5xl justify-end px-6">
        <MarqueeToggle targetId="template-marquee" />
      </div>
    </section>
  )
}
