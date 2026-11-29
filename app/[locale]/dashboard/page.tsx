import { getTranslations, setRequestLocale } from 'next-intl/server'
import type { Metadata } from 'next'
import { SiteNav } from '@/components/marketing/site-nav'
import { PageHeader } from '@/components/marketing/page-header'
import { DashboardGrid } from '@/components/dashboard/dashboard-grid'
import { resolveLocale } from '@/i18n/routing'

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const locale = resolveLocale((await params).locale)
  const t = await getTranslations({ locale, namespace: 'dashboard' })
  return { title: `${t('title')} - CVify`, robots: { index: false, follow: false } }
}

export default async function DashboardPage({ params }: { params: Promise<{ locale: string }> }) {
  const locale = resolveLocale((await params).locale)
  setRequestLocale(locale)
  const t = await getTranslations({ locale, namespace: 'dashboard' })

  return (
    <div className="min-h-dvh bg-background">
      <SiteNav />
      <main id="main" tabIndex={-1} className="max-w-5xl mx-auto px-6 py-12 md:py-16 outline-none">
        <PageHeader title={t('title')} subtitle={t('subtitle')} />
        <DashboardGrid />
      </main>
    </div>
  )
}
