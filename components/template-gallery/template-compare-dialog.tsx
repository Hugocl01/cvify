'use client'

import { useMemo } from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { FileText, Mail } from 'lucide-react'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { templateComponents } from '@/components/resume/templates'
import { PAGE_WIDTH_PX, PAGE_HEIGHT_PX } from '@/components/resume/templates/shared'
import { generateSampleResume } from '@/lib/sample-resume'
import type { TemplateType, ResumeSettings } from '@/types/resume'
import type { DocumentKind } from '@/types/document'

const DEFAULT_COLOR = '#0A66C2'
// Fixed preview width, scaled down from the real A4 page size — same fixed-scale
// thumbnail approach already used for TemplateThumb/dashboard cards elsewhere.
const PREVIEW_WIDTH = 260
const PREVIEW_SCALE = PREVIEW_WIDTH / PAGE_WIDTH_PX

interface TemplateCompareDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  templateIds: TemplateType[]
  onUse: (kind: DocumentKind, id: TemplateType) => void
}

/**
 * Side-by-side look at up to 3 real templates rendered with the same sample
 * data — deciding between 24 templates one preview at a time is slow, this
 * puts them next to each other. Always renders the resume templates (the
 * cover-letter twin shares the same visual identity by design), since
 * comparing look-and-feel is the point, not the document kind.
 */
export function TemplateCompareDialog({ open, onOpenChange, templateIds, onUse }: TemplateCompareDialogProps) {
  const t = useTranslations('templateGallery')
  const tSettings = useTranslations('editor.settings')
  const locale = useLocale() as 'es' | 'en'
  const sampleData = useMemo(() => generateSampleResume(locale), [locale])
  const baseSettings: Omit<ResumeSettings, 'template'> = useMemo(() => ({
    primaryColor: DEFAULT_COLOR,
    fontFamily: 'sans',
    fontScale: 100,
    lineHeight: 1.5,
    contentLanguage: locale,
    spacing: 100,
    pageBreaks: [],
  }), [locale])

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {/* DialogContent's own default is `sm:max-w-lg` — a plain `max-w-4xl` here
          loses to it at ≥640px because Tailwind emits responsive variants after
          the base layer, so the override needs the same `sm:` modifier to win. */}
      <DialogContent className="sm:max-w-4xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{t('compareTitle')}</DialogTitle>
        </DialogHeader>
        <div className="flex flex-wrap justify-center gap-6">
          {templateIds.map((id) => {
            const TemplateComponent = templateComponents[id]
            return (
              <div key={id} className="flex flex-col" style={{ width: PREVIEW_WIDTH }}>
                <div
                  className="rounded-lg border overflow-hidden bg-white"
                  style={{ width: PREVIEW_WIDTH, height: PAGE_HEIGHT_PX * PREVIEW_SCALE }}
                >
                  <div style={{ width: PAGE_WIDTH_PX, transform: `scale(${PREVIEW_SCALE})`, transformOrigin: 'top left' }}>
                    <TemplateComponent data={sampleData} settings={{ ...baseSettings, template: id }} />
                  </div>
                </div>
                <p className="text-[13px] font-medium tracking-tight mt-3">{tSettings(`templates.${id}.name`)}</p>
                <div className="flex gap-1.5 mt-2">
                  <Button size="sm" variant="outline" className="flex-1 text-xs" onClick={() => onUse('resume', id)}>
                    <FileText className="w-3.5 h-3.5 mr-1" />
                    {t('useResumeTemplate')}
                  </Button>
                  <Button size="sm" variant="outline" className="flex-1 text-xs" onClick={() => onUse('cover-letter', id)}>
                    <Mail className="w-3.5 h-3.5 mr-1" />
                    {t('useCoverLetterTemplate')}
                  </Button>
                </div>
              </div>
            )
          })}
        </div>
      </DialogContent>
    </Dialog>
  )
}
