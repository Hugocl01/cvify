import { getTranslations } from 'next-intl/server'
import { renderOgImage } from '@/lib/og-image'
import { routing, resolveLocale } from '@/i18n/routing'

export const alt = 'CVify'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }))
}

export default async function Image({ params }: { params: Promise<{ locale: string }> }) {
  const locale = resolveLocale((await params).locale)
  const t = await getTranslations({ locale, namespace: 'templateGallery' })
  return renderOgImage({ title: t('title'), subtitle: t('subtitle') })
}
