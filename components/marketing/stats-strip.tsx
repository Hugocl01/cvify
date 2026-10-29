import { useTranslations } from 'next-intl'
import { CountUp } from '@/components/motion/count-up'
import { Stagger, StaggerItem } from '@/components/motion/reveal'
import { TEMPLATE_COUNT } from '@/lib/template-registry'

export function StatsStrip() {
  const t = useTranslations('landing')
  const stats = [
    // The real number of templates (every id the gallery and the editor offer), never a typed-in figure.
    { value: TEMPLATE_COUNT, suffix: '', label: t('statTemplates'), testId: 'stat-templates' },
    { value: 0, suffix: '', label: t('statAccounts'), testId: 'stat-accounts' },
    { value: 100, suffix: '%', label: t('statLocal'), testId: 'stat-local' },
  ]

  return (
    <div className="mx-auto max-w-5xl px-6 pb-24 md:pb-32">
      <Stagger className="grid grid-cols-3 border-y py-8">
        {stats.map((stat, i) => (
          <StaggerItem key={stat.label} className={`px-3 text-center md:px-4 ${i > 0 ? 'border-l' : ''}`}>
            <p data-testid={stat.testId} className="font-editorial text-3xl tracking-[-0.03em] tabular-nums sm:text-4xl md:text-5xl">
              <CountUp to={stat.value} suffix={stat.suffix} />
            </p>
            <p className="mt-1.5 text-[12.5px] text-muted-foreground">{stat.label}</p>
          </StaggerItem>
        ))}
      </Stagger>
    </div>
  )
}
