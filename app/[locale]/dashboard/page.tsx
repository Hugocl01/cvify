import { getTranslations, setRequestLocale } from 'next-intl/server'
import type { Metadata } from 'next'
import { SiteNav } from '@/components/marketing/site-nav'
import { PageHeader } from '@/components/marketing/page-header'
import { DashboardGrid } from '@/components/dashboard/dashboard-grid'

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: 'dashboard' })
  return { title: `${t('title')} - CVify`, robots: { index: false, follow: false } }
}

export default async function DashboardPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  setRequestLocale(locale)
  const t = await getTranslations({ locale, namespace: 'dashboard' })

  return (
    <div className="min-h-screen bg-background">
      <SiteNav />
      <main id="main" tabIndex={-1} className="max-w-5xl mx-auto px-6 md:px-8 py-12 md:py-16 outline-none">
        <PageHeader title={t('title')} subtitle={t('subtitle')} />
        <DashboardGrid />
      </main>
    </div>
  )
}
