'use client'

import { useRef, useState, type ReactNode } from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { toast } from 'sonner'
import { extractPdfLines } from '@/lib/pdf-text'
import { parseResumeText } from '@/lib/import-pdf'
import { trackEvent } from '@/lib/analytics'
import { defaultResumeSettings } from '@/lib/document-normalize'
import type { useDocumentStore } from '@/hooks/use-document-store'

type Store = ReturnType<typeof useDocumentStore>

async function readDocx(file: File): Promise<string[]> {
  const { extractDocxLines } = await import('@/lib/import-docx')
  return extractDocxLines(new Uint8Array(await file.arrayBuffer()))
}

/**
 * Hook that owns the hidden file input and the whole import flow, so any trigger (menu item,
 * command palette, empty-state button) can call `pick()`. Returns the input element to render.
 */
export function usePdfImport(store: Store): { pick: () => void; busy: boolean; input: ReactNode } {
  const t = useTranslations('editor.importPdf')
  const locale = useLocale() as 'es' | 'en'
  const inputRef = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)

  const handleFile = async (file: File | undefined) => {
    if (!file) return
    setBusy(true)
    const toastId = toast.loading(t('reading'))
    try {
      const isDocx = /\.docx$/i.test(file.name) || file.type.includes('wordprocessingml')
      // Both extractors are loaded on demand: each pulls in a library that only this action needs.
      const lines = isDocx ? await readDocx(file) : await extractPdfLines(file)
      const { data, found, isLinkedIn } = parseResumeText(lines)
      if (found.experiences === 0 && found.education === 0 && !data.personalInfo.fullName) {
        toast.error(t('nothingFound'), { id: toastId })
        return
      }
      trackEvent('document_imported', { source: isDocx ? 'docx' : 'pdf' })
      const name = data.personalInfo.fullName || file.name.replace(/\.(pdf|docx)$/i, '')
      store.importDocument({
        kind: 'resume',
        name,
        data,
        settings: { ...defaultResumeSettings, contentLanguage: locale },
      })
      toast.success(t('done', { name }), {
        id: toastId,
        description: t(isLinkedIn ? 'summaryLinkedIn' : 'summary', { experiences: found.experiences, education: found.education, skills: found.skills }),
        duration: 9000,
      })
    } catch (e) {
      // PdfImportError and DocxImportError both carry one of these codes (the docx one is lazy, so it can't be imported here).
      const known = ['tooLarge', 'unreadable', 'noText'] as const
      const raw = e instanceof Error && 'code' in e ? String((e as { code: unknown }).code) : ''
      const code = known.find((k) => k === raw) ?? 'unreadable'
      toast.error(t(`errors.${code}`), { id: toastId })
    } finally {
      setBusy(false)
    }
  }

  const input = (
    <input
      ref={inputRef}
      type="file"
      accept="application/pdf,.pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,.docx"
      className="hidden"
      onChange={(e) => {
        void handleFile(e.target.files?.[0])
        e.target.value = ''
      }}
    />
  )

  return { pick: () => inputRef.current?.click(), busy, input }
}
