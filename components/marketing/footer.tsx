import { useTranslations } from 'next-intl'
import { Link } from '@/i18n/routing'
import { LogoMark } from './logo'

export function Footer() {
  const t = useTranslations('landing')
  const year = new Date().getFullYear()

  return (
    <footer className="border-t">
      <div className="max-w-5xl mx-auto px-6 py-10 flex flex-col sm:flex-row sm:items-start justify-between gap-8">
        <div>
          <div className="flex items-center gap-2">
            <LogoMark className="size-5" />
            <p className="font-editorial text-[15px]">CVify</p>
          </div>
          <p className="text-[13px] text-muted-foreground mt-1 max-w-xs">{t('footerTagline')}</p>
        </div>

        <div className="flex flex-wrap gap-8">
          <div>
            <p className="text-[11px] uppercase tracking-wide text-muted-foreground mb-2">{t('footerLegal')}</p>
            <div className="flex flex-col gap-1.5 text-[13px]">
              <Link href="/legal/privacy" className="text-muted-foreground hover:text-foreground transition-colors">
                {t('footerPrivacy')}
              </Link>
              <Link href="/legal/cookies" className="text-muted-foreground hover:text-foreground transition-colors">
                {t('footerCookies')}
              </Link>
              <Link href="/legal/terms" className="text-muted-foreground hover:text-foreground transition-colors">
                {t('footerTerms')}
              </Link>
            </div>
          </div>

        </div>
      </div>
      <div className="max-w-5xl mx-auto px-6 pb-8 text-[11px] text-muted-foreground">
        © {year} CVify. {t('footerLicense')}
      </div>
    </footer>
  )
}
