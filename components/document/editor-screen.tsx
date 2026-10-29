'use client'

import { useDocumentStore } from '@/hooks/use-document-store'
import { BrandLoader } from '@/components/marketing/brand-loader'
import { ResumeBuilder } from '@/components/resume/resume-builder'
import { CoverLetterBuilder } from '@/components/cover-letter/cover-letter-builder'

/**
 * Single entry point for /editor. Owns the one `useDocumentStore()` instance
 * for the whole editor screen and renders the matching builder for the
 * active document's kind — `ResumeBuilder`/`CoverLetterBuilder` each take the
 * store as a prop rather than creating their own instance, since two
 * independent instances would each run their own load/debounced-save effects
 * against the same localStorage key.
 */
export function EditorScreen() {
  const store = useDocumentStore()

  if (!store.isLoaded) {
    return (
      <BrandLoader />
    )
  }

  if (store.activeDocument?.kind === 'cover-letter') {
    return <CoverLetterBuilder store={store} />
  }
  return <ResumeBuilder store={store} />
}
