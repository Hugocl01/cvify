'use client'

import { coverLetterTemplateComponents } from './templates'
import type { CoverLetterPreviewProps } from './templates/shared'
import { DocumentPreview } from '@/components/document/document-preview'

export function CoverLetterPreview({ data, settings, fitNonce, onFit }: CoverLetterPreviewProps) {
  const TemplateComponent = coverLetterTemplateComponents[settings.template] || coverLetterTemplateComponents.linkedin
  return <DocumentPreview data={data} settings={settings} TemplateComponent={TemplateComponent} fitNonce={fitNonce} onFit={onFit} />
}
