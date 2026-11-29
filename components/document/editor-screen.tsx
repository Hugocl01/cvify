'use client'

import { useSharedDocumentStore } from '@/components/document/document-store-provider'
import { BrandLoader } from '@/components/marketing/brand-loader'
import { ResumeBuilder } from '@/components/resume/resume-builder'
import { CoverLetterBuilder } from '@/components/cover-letter/cover-letter-builder'
import { useUndoShortcuts } from '@/hooks/use-undo-shortcuts'

/**
 * Single entry point for /editor. Reads the app's one shared document store
 * (see document-store-provider.tsx) and renders the matching builder for the
 * active document's kind — `ResumeBuilder`/`CoverLetterBuilder` each take the
 * store as a prop rather than creating their own instance, since two
 * independent instances would each run their own load/debounced-save effects
 * against the same localStorage key.
 */
export function EditorScreen() {
  const store = useSharedDocumentStore()
  useUndoShortcuts(store.undo, store.redo)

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
