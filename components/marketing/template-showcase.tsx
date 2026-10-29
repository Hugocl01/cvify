import { useTranslations } from 'next-intl'
import { ArrowRight } from 'lucide-react'
import { Link } from '@/i18n/routing'
import { TEMPLATE_COUNT, TEMPLATE_IDS } from '@/lib/template-registry'
import { Reveal } from '@/components/motion/reveal'
import { MarqueeToggle } from './marquee-toggle'
import { TemplateMarqueeRow } from './template-marquee'
import { TemplateStage } from './template-stage'
import type { TemplateType } from '@/types/resume'

// A varied handful for the featured stage: sidebar, editorial, dark, formal, minimalist and bold.
const FEATURED: TemplateType[] = ['modern', 'editorial', 'developer', 'executive', 'swiss', 'creative']

export function TemplateShowcase() {
  const t = useTranslations('landing')
  const tSettings = useTranslations('editor.settings')

  const names = Object.fromEntries(TEMPLATE_IDS.map((id) => [id, tSettings(`templates.${id}.name`)]))
  const featured = FEATURED.map((id) => ({ id, name: names[id], description: tSettings(`templates.${id}.description`) }))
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

      <Reveal y={40}>
        <TemplateStage items={featured} />
      </Reveal>

      <Reveal y={40} className="space-y-2" id="template-marquee">
        <TemplateMarqueeRow ids={TEMPLATE_IDS.slice(0, half)} offset={0} duration={70} names={names} />
        <TemplateMarqueeRow ids={TEMPLATE_IDS.slice(half)} offset={3} reverse duration={80} names={names} />
      </Reveal>
      <div className="mx-auto mt-4 flex max-w-5xl justify-end px-6">
        <MarqueeToggle targetId="template-marquee" />
      </div>
    </section>
  )
}
