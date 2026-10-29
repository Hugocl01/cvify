import { getTranslations, setRequestLocale } from 'next-intl/server'
import type { Metadata } from 'next'
import { SiteNav } from '@/components/marketing/site-nav'
import { PageHeader } from '@/components/marketing/page-header'
import { ApplicationsBoard } from '@/components/applications/applications-board'

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: 'applications' })
  // Personal, local-only data: nothing here for a search engine.
  return { title: `${t('title')} - CVify`, robots: { index: false, follow: false } }
}

export default async function ApplicationsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  setRequestLocale(locale)
  const t = await getTranslations({ locale, namespace: 'applications' })

  return (
    <div className="min-h-screen bg-background">
      <SiteNav wide />
      <main id="main" tabIndex={-1} className="mx-auto max-w-6xl px-6 py-12 md:px-8 md:py-16 outline-none">
        <PageHeader title={t('title')} subtitle={t('subtitle')} />
        <ApplicationsBoard />
      </main>
    </div>
  )
}
