import type { Metadata } from 'next'
import { LegalPage } from '@/components/legal/legal-page'
import { termsEs } from '@/content/legal/terms.es'

const CONTENT = termsEs

export function generateMetadata(): Metadata {
  return {
    title: `${CONTENT.title} - CVify`,
  }
}

export default function TermsPage() {
  return <LegalPage content={CONTENT} />
}
