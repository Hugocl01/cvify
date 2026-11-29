'use client'

import type { ReactNode } from 'react'
import { useTranslations } from 'next-intl'
import { ErrorBoundary } from '@/components/error-boundary'
import { Button } from '@/components/ui/button'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useIsMobile } from '@/hooks/use-mobile'
import type { BuilderNamespace } from './editor-namespace'

const TAB_CLASS =
  'flex-1 rounded-none border-0 border-b-2 border-transparent -mb-px text-[13px] font-medium text-muted-foreground data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-foreground data-[state=active]:text-foreground'

interface EditorLayoutProps {
  namespace: BuilderNamespace
  /** The form panel's top bar (see EditorHeader). */
  header: ReactNode
  /** The form itself, scrolled under the header. */
  form: ReactNode
  /** The live preview, wrapped in an error boundary here. */
  preview: ReactNode
  /** The template / colour / font / download controls. Over the preview on a desktop, in a strip at the bottom on a phone. */
  settingsPanel: ReactNode
  /** Switches the document to a template that always renders, when the chosen one throws. */
  onFallbackTemplate: () => void
  showLiveHint?: boolean
  /** Dialogs and the command palette. */
  overlays: ReactNode
}

/** Form on the left and preview on the right on a desktop; edit / preview tabs on a phone. Same for a CV and a letter. */
export function EditorLayout({ namespace, header, form, preview, settingsPanel, onFallbackTemplate, showLiveHint, overlays }: EditorLayoutProps) {
  const isMobile = useIsMobile()
  const t = useTranslations(namespace)
  const tCommon = useTranslations('common')

  // On a phone the whole page (tabs + panels + settings strip) is the one <main>, so the form panel is a plain div.
  const FormRoot = isMobile ? 'div' : 'main'

  const formPanel = (
    <FormRoot {...(isMobile ? {} : { id: 'main', tabIndex: -1 })} className="h-full flex flex-col bg-background outline-none">
      {header}
      <ScrollArea className="flex-1 min-h-0">
        <div className="px-6 md:px-8 pt-2 pb-32">{form}</div>
      </ScrollArea>
    </FormRoot>
  )

  const previewPanel = (
    <aside aria-label={t('previewLabel')} className="h-full flex flex-col bg-muted/40">
      {/* A size container: the toolbar's labels and the live hint appear by the width this bar actually has (the
          form panel takes part of the window), not by the window's width — which let "Descargar" spill past the edge. */}
      <div className="@container/preview-bar px-6 md:px-8 py-3 border-b bg-background no-print flex items-center justify-between gap-3 min-h-14">
        <div className="flex items-baseline gap-3 min-w-0">
          <span className="eyebrow shrink-0">{t('previewLabel')}</span>
          {showLiveHint && <span className="hidden @min-[64rem]/preview-bar:inline truncate text-[13px] text-muted-foreground">{t('previewLiveHint')}</span>}
        </div>
        {!isMobile && settingsPanel}
      </div>
      <div className="flex-1 min-h-0 overflow-auto px-6 md:px-10 py-10 md:py-14 pb-24" tabIndex={0} role="region" aria-label={t('previewLabel')}>
        <div className="max-w-205 mx-auto">
          <ErrorBoundary
            fallback={(_error, reset) => (
              <div className="max-w-sm mx-auto text-center py-20">
                <p className="text-sm font-medium">{t('previewErrorTitle')}</p>
                <p className="text-[13px] text-muted-foreground mt-1 mb-4 leading-relaxed">{t('previewErrorBody')}</p>
                <div className="flex items-center justify-center gap-2">
                  <Button size="sm" variant="outline" onClick={reset}>{tCommon('retry')}</Button>
                  <Button
                    size="sm"
                    onClick={() => {
                      onFallbackTemplate()
                      reset()
                    }}
                  >
                    {t('previewErrorFallback')}
                  </Button>
                </div>
              </div>
            )}
          >
            {preview}
          </ErrorBoundary>
        </div>
      </div>
    </aside>
  )

  if (isMobile) {
    return (
      <main id="main" tabIndex={-1} className="min-h-dvh flex flex-col outline-none">
        <Tabs defaultValue="edit" className="flex-1 flex flex-col">
          <nav aria-label={tCommon('editorSections')}>
            <TabsList className="w-full rounded-none border-b bg-background h-12 p-0 gap-0">
              <TabsTrigger value="edit" className={TAB_CLASS}>{t('editTab')}</TabsTrigger>
              <TabsTrigger value="preview" className={TAB_CLASS}>{t('previewTab')}</TabsTrigger>
            </TabsList>
          </nav>
          <TabsContent value="edit" tabIndex={undefined} className="flex-1 m-0">
            {formPanel}
          </TabsContent>
          <TabsContent value="preview" className="flex-1 m-0">
            {previewPanel}
          </TabsContent>
        </Tabs>
        <div className="border-t bg-background px-3 py-2 overflow-x-auto no-print [&_.eyebrow]:hidden">{settingsPanel}</div>
        {overlays}
      </main>
    )
  }

  return (
    <div className="min-h-dvh flex">
      {/* Left panel: form */}
      <div className="w-[45%] max-w-140 h-dvh border-r no-print">{formPanel}</div>
      {/* Right panel: preview */}
      {/* min-w-0: a flex item won't shrink below its content's width by default, and the A4 page is wider than this
          column on a laptop — the whole page then scrolled sideways instead of the preview scaling down. */}
      <div className="flex-1 min-w-0 h-dvh print:w-full">{previewPanel}</div>
      {overlays}
    </div>
  )
}
