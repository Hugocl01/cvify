import { getTranslations, setRequestLocale } from 'next-intl/server'
import type { Metadata } from 'next'
import { SiteNav } from '@/components/marketing/site-nav'
import { Hero } from '@/components/marketing/hero'
import { StatsStrip } from '@/components/marketing/stats-strip'
import { ProductShowcase } from '@/components/marketing/product-showcase'
import { HowItWorks } from '@/components/marketing/how-it-works'
import { FeatureGrid } from '@/components/marketing/feature-grid'
import { TemplateShowcase } from '@/components/marketing/template-showcase'
import { CtaBand } from '@/components/marketing/cta-band'
import { Footer } from '@/components/marketing/footer'
import { TEMPLATE_COUNT } from '@/lib/template-registry'
import { resolveLocale } from '@/i18n/routing'

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const locale = resolveLocale((await params).locale)
  const t = await getTranslations({ locale, namespace: 'landing' })

  return {
    title: `CVify - ${t("heroTitle")}`,
    description: t('heroSubtitle', { count: TEMPLATE_COUNT }),
    openGraph: {
      title: `CVify - ${t("heroTitle")}`,
      description: t('heroSubtitle', { count: TEMPLATE_COUNT }),
    },
  }
}

export default async function LocaleHomePage({ params }: { params: Promise<{ locale: string }> }) {
  const locale = resolveLocale((await params).locale)
  // Without this, next-intl reads the request headers and the page can't be prerendered.
  setRequestLocale(locale)

  return (
    <div className="min-h-dvh bg-background flex flex-col">
      <SiteNav />
      <main id="main" tabIndex={-1} className="flex-1 outline-none">
        <Hero>
          <StatsStrip />
        </Hero>
        <ProductShowcase />
        <FeatureGrid />
        <HowItWorks />
        <TemplateShowcase />
        <CtaBand />
      </main>
      <Footer />
    </div>
  )
}
