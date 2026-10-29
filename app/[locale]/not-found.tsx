import { useTranslations } from 'next-intl'
import { Link } from '@/i18n/routing'
import { Button } from '@/components/ui/button'
import { StatusScreen } from '@/components/marketing/status-screen'

export default function LocaleNotFound() {
  const t = useTranslations('common')

  return (
    <StatusScreen variant="not-found" title={t('notFoundTitle')} body={t('notFoundBody')}>
      <Button asChild className="rounded-full px-5">
        <Link href="/">{t('notFoundCta')}</Link>
      </Button>
    </StatusScreen>
  )
}
