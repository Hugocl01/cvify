import type { Metadata } from 'next'
import { LegalPage } from '@/components/legal/legal-page'
import { privacyEs } from '@/content/legal/privacy.es'

const CONTENT = privacyEs

export function generateMetadata(): Metadata {
  return {
    title: `${CONTENT.title} - CVify`,
  }
}

export default function PrivacyPage() {
  return <LegalPage content={CONTENT} />
}
