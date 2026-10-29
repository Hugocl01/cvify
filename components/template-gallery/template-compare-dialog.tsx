'use client'

import { useMemo } from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { FileText, Mail } from 'lucide-react'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { generateSampleResume } from '@/lib/sample-resume'
import { TemplateLivePreview } from './template-live-preview'
import type { TemplateType } from '@/types/resume'
import type { DocumentKind } from '@/types/document'

const DEFAULT_COLOR = '#0A66C2'
// Widest a single column gets. Two templates then sit centred instead of stretching across the whole dialog.
const COLUMN_MAX_PX = 340
const GAP_PX = 24

interface TemplateCompareDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  templateIds: TemplateType[]
  onUse: (kind: DocumentKind, id: TemplateType) => void
}

/**
 * Side-by-side look at up to 3 real templates rendered with the same sample
 * data — deciding between 28 templates one preview at a time is slow, this
 * puts them next to each other. Always renders the resume templates (the
 * cover-letter twin shares the same visual identity by design), since
 * comparing look-and-feel is the point, not the document kind.
 */
export function TemplateCompareDialog({ open, onOpenChange, templateIds, onUse }: TemplateCompareDialogProps) {
  const t = useTranslations('templateGallery')
  const tSettings = useTranslations('editor.settings')
  const locale = useLocale() as 'es' | 'en'
  const sampleData = useMemo(() => generateSampleResume(locale), [locale])
  const count = templateIds.length

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {/* DialogContent's own default is `sm:max-w-lg`; a plain `max-w-*` here would lose to it at >=640px because
          Tailwind emits responsive variants after the base layer, so the override needs the same `sm:` modifier. */}
      <DialogContent className="max-h-[90vh] gap-5 overflow-y-auto p-6 sm:max-w-6xl sm:p-8">
        <DialogHeader className="pr-8">
          <DialogTitle className="text-lg">{t('compareTitle')}</DialogTitle>
          <DialogDescription>{t('compareHint')}</DialogDescription>
        </DialogHeader>

        <div
          className="mx-auto grid w-full grid-cols-1 gap-8 md:[grid-template-columns:repeat(var(--cols),minmax(0,1fr))]"
          style={{ ['--cols' as string]: count, maxWidth: count * COLUMN_MAX_PX + (count - 1) * GAP_PX }}
        >
          {templateIds.map((id) => (
            <div key={id} className="mx-auto flex w-full max-w-[340px] flex-col md:max-w-none">
              <div className="aspect-[210/297] w-full rounded-xl bg-muted/60 p-2.5">
                <TemplateLivePreview kind="resume" id={id} color={DEFAULT_COLOR} data={sampleData} language={locale} />
              </div>
              <p className="mt-4 text-[15px] font-medium tracking-tight">{tSettings(`templates.${id}.name`)}</p>
              <p className="mt-0.5 mb-4 text-xs leading-relaxed text-muted-foreground">{tSettings(`templates.${id}.description`)}</p>
              <div className="mt-auto flex gap-2">
                <Button size="sm" className="flex-1 text-xs" onClick={() => onUse('resume', id)}>
                  <FileText className="size-3.5" />
                  {t('useResumeTemplate')}
                </Button>
                <Button size="sm" variant="outline" className="flex-1 text-xs" onClick={() => onUse('cover-letter', id)}>
                  <Mail className="size-3.5" />
                  {t('useCoverLetterTemplate')}
                </Button>
              </div>
            </div>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  )
}
