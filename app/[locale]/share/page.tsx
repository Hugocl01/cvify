import type { Metadata } from 'next'
import { templateFontVariables } from '@/lib/template-fonts'
import { ShareScreen } from '@/components/document/share-screen'

// The document is entirely in the URL's `#` fragment — never seen by the
// server — so there's nothing here for a search engine to index anyway.
// Never reveal to the sites linked from a shared CV which link the visitor opened.
export const metadata: Metadata = { robots: { index: false, follow: false }, referrer: 'no-referrer' }

export default function SharePage() {
  return (
    <div className={templateFontVariables}>
      <ShareScreen />
    </div>
  )
}
