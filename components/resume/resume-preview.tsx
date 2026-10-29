'use client'

import { templateComponents } from './templates'
import { heading, type ResumePreviewProps } from './templates/shared'
import { DocumentPreview } from '@/components/document/document-preview'

// Re-exported for existing consumers (settings-panel.tsx imports FONT_FAMILY_STACKS
// from here; nothing outside this module needs to know the templates moved to ./templates).
export { PAGE_WIDTH_PX, PAGE_HEIGHT_PX, FONT_FAMILY_STACKS } from './templates/shared'

export function ResumePreview({ data, settings, fitNonce, onFit }: ResumePreviewProps) {
  const TemplateComponent = templateComponents[settings.template] || templateComponents.linkedin
  const breakBefore = (settings.pageBreaks ?? []).map((section) => heading(settings.contentLanguage, section))
  return <DocumentPreview data={data} settings={settings} TemplateComponent={TemplateComponent} fitNonce={fitNonce} onFit={onFit} breakBefore={breakBefore} />
}
