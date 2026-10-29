import type { Metadata } from 'next'
import { templateFontVariables } from '@/lib/template-fonts'
import { EditorScreen } from '@/components/document/editor-screen'

export const metadata: Metadata = { robots: { index: false, follow: false } }

export default function Page() {
  return (
    <div className={templateFontVariables}>
      <EditorScreen />
    </div>
  )
}
