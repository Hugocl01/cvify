import type { Metadata, Viewport } from 'next'
import { Geist, Geist_Mono } from 'next/font/google'
import { hasLocale, NextIntlClientProvider } from 'next-intl'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { notFound } from 'next/navigation'
import { Analytics } from '@vercel/analytics/next'
import { ThemeProvider } from '@/components/theme-provider'
import { Toaster } from '@/components/ui/sonner'
import { SkipLink } from '@/components/a11y/skip-link'
import { DocumentStoreProvider } from '@/components/document/document-store-provider'
import { MotionProvider } from '@/components/motion/motion-provider'
import { RegisterServiceWorker } from '@/components/pwa/register-service-worker'
import { routing } from '@/i18n/routing'
import { TEMPLATE_COUNT } from '@/lib/template-registry'
import '../globals.css'

const _geist = Geist({ subsets: ["latin"] });
const _geistMono = Geist_Mono({ subsets: ["latin"] });

const title = 'CVify - Crea tu currículum profesional'
const description =
  'Crea currículums profesionales con vista previa en tiempo real, ' + TEMPLATE_COUNT + ' plantillas, paginación real y exportación a PDF.'

// TODO(i18n): this metadata block is still locale-agnostic (Spanish only) — split
// into a per-locale generateMetadata once the marketing/legal pages land and give
// each route its own metadata instead of inheriting this one.
export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? 'https://cvify.vercel.app'),
  title,
  description,
  applicationName: 'CVify',
  generator: 'Next.js',
  keywords: ['currículum', 'CV', 'crear CV', 'plantillas de CV', 'CV en PDF', 'currículum online'],
  icons: {
    icon: [
      { url: '/icon.svg', type: 'image/svg+xml' },
      { url: '/icon-48x48.png', sizes: '48x48', type: 'image/png' },
    ],
    apple: '/apple-icon.png',
  },
  robots: {
    index: true,
    follow: true,
  },
  openGraph: {
    title,
    description,
    siteName: 'CVify',
    type: 'website',
    locale: 'es_ES',
  },
  twitter: {
    card: 'summary_large_image',
    title,
    description,
  },
}

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#f5f5f7' },
    { media: '(prefers-color-scheme: dark)', color: '#1d1d1f' },
  ],
}

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }))
}

export default async function RootLayout({
  children,
  params,
}: Readonly<{
  children: React.ReactNode
  params: Promise<{ locale: string }>
}>) {
  const { locale } = await params
  if (!hasLocale(routing.locales, locale)) {
    notFound()
  }
  setRequestLocale(locale)
  const tCommon = await getTranslations({ locale, namespace: 'common' })

  return (
    <html lang={locale} suppressHydrationWarning>
      <body className="font-sans antialiased">
        <NextIntlClientProvider>
          <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
            <SkipLink label={tCommon('skipToContent')} />
            <MotionProvider>
              <DocumentStoreProvider>{children}</DocumentStoreProvider>
            </MotionProvider>
            <Toaster />
            <Analytics />
            <RegisterServiceWorker />
          </ThemeProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  )
}
