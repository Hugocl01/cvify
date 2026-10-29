import { getTranslations, setRequestLocale } from 'next-intl/server'
import type { Metadata } from 'next'
import { SiteNav } from '@/components/marketing/site-nav'
import { PageHeader } from '@/components/marketing/page-header'
import { Footer } from '@/components/marketing/footer'
import { TemplateGalleryGrid } from '@/components/template-gallery/template-gallery-grid'

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: 'templateGallery' })
  return {
    title: `${t('title')} - CVify`,
    description: t('subtitle'),
  }
}

export default async function TemplatesPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  setRequestLocale(locale)
  const t = await getTranslations({ locale, namespace: 'templateGallery' })

  return (
    <div className="min-h-screen bg-background">
      <SiteNav />
      <main id="main" tabIndex={-1} className="max-w-5xl mx-auto px-6 md:px-8 py-12 md:py-16 outline-none">
        <PageHeader title={t('title')} subtitle={t('subtitle')} />
        <TemplateGalleryGrid />
      </main>
      <Footer />
    </div>
  )
}
