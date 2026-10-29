import type { Metadata } from 'next'
import { setRequestLocale } from 'next-intl/server'
import { templateFontVariables } from '@/lib/template-fonts'
import { ShareScreen } from '@/components/document/share-screen'

// A short link's content is end-to-end encrypted and its key lives in the URL fragment: there is
// nothing here for a search engine, and nothing in the page shell that varies per link.
export const metadata: Metadata = { robots: { index: false, follow: false }, referrer: 'no-referrer' }

// Every id renders the same shell (the id is read on the client), so it can be prerendered once.
export function generateStaticParams() {
  return []
}

export default async function ShortSharePage({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale, id } = await params
  setRequestLocale(locale)
  return (
    <div className={templateFontVariables}>
      <ShareScreen shortId={id} />
    </div>
  )
}
