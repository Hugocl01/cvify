import type { Metadata } from 'next'
import { LegalPage } from '@/components/legal/legal-page'
import { cookiesEs } from '@/content/legal/cookies.es'

const CONTENT = cookiesEs

export function generateMetadata(): Metadata {
  return {
    title: `${CONTENT.title} - CVify`,
  }
}

export default function CookiesPage() {
  return <LegalPage content={CONTENT} />
}
