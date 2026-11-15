'use client'

import { useRef, useState } from 'react'
import { toast } from 'sonner'
import { useLocale, useTranslations } from 'next-intl'
import { User, Building2, MessageSquare, AlignLeft, PenLine, Download, Upload, Share2, FileDown, FileText, Sparkles, Undo2, Redo2, History as HistoryIcon, Briefcase as BriefcaseIcon } from 'lucide-react'
import { trackEvent } from '@/lib/analytics'
import { useCoverLetterEditor } from '@/hooks/use-cover-letter-editor'
import type { useDocumentStore } from '@/hooks/use-document-store'
import { downloadCoverLetterAsJson, parseImportedCoverLetter, ImportError } from '@/lib/cover-letter-io'
import { coverLetterToDocxBlob } from '@/lib/cover-letter-docx-export'
import { type CommandActionGroup } from '@/components/document/command-palette'
import { useDocumentCommands } from '@/components/document/document-commands'
import { DocumentOverlays } from '@/components/document/document-overlays'
import { EditorHeader } from '@/components/document/editor-header'
import { EditorLayout } from '@/components/document/editor-layout'
import { EditorStartCard } from '@/components/document/editor-start-card'
import { SectionLabel } from '@/components/document/section-label'
import { useDocumentUi } from '@/components/document/use-document-ui'
import { MAX_IMPORT_BYTES, slugifyFileName } from '@/lib/document-io'
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion'
import { Button } from '@/components/ui/button'
import { PersonalInfoForm } from '@/components/resume/personal-info-form'
import { RecipientForm } from './recipient-form'
import { GreetingForm } from './greeting-form'
import { BodyParagraphsForm } from './body-paragraphs-form'
import { ClosingForm } from './closing-form'
import { PullFromResumeButton } from './pull-from-resume-button'
import { CoverLetterPreview } from './cover-letter-preview'
import { SettingsPanel, type SettingsPanelHandle } from '@/components/resume/settings-panel'
import type { ResumeDocument } from '@/types/document'

const NAMESPACE = 'coverLetter.builder'

export function CoverLetterBuilder({ store }: { store: ReturnType<typeof useDocumentStore> }) {
  const locale = useLocale() as 'es' | 'en'
  const t = useTranslations(NAMESPACE)
  const tIo = useTranslations('io')
  const tCommand = useTranslations('editor.commandPalette')
  const tHistory = useTranslations('editor.history')
  const tTrack = useTranslations('applications')
  const tSettings = useTranslations('editor.settings')
  const ui = useDocumentUi()
  const [fitNonce, setFitNonce] = useState(0)
  const {
    data,
    settings,
    documents,
    activeId,
    switchDocument,
    createDocument,
    importDocument,
    duplicateDocument,
    undo,
    redo,
    canUndo,
    canRedo,
    loadSample,
    updatePersonalInfo,
    updateRecipient,
    updateDate,
    updateSubject,
    updateGreeting,
    addBodyParagraph,
    updateBodyParagraph,
    removeBodyParagraph,
    reorderBodyParagraphs,
    updateClosing,
    updateSignatureName,
    pullContactFromResume,
    updateSettings,
  } = useCoverLetterEditor(store)

  const importInputRef = useRef<HTMLInputElement>(null)
  const settingsPanelRef = useRef<SettingsPanelHandle>(null)
  const activeDocument = documents.find((doc) => doc.id === activeId)
  const resumeDocuments = store.documents.filter((doc): doc is ResumeDocument => doc.kind === 'resume')
  const isLetterEmpty = data.bodyParagraphs.every((p) => !p.text.trim()) && !data.recipient.companyName.trim()

  const handleExport = () => {
    trackEvent('document_exported', { format: 'json' })
    if (activeDocument) downloadCoverLetterAsJson(activeDocument)
  }

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    try {
      if (file.size > MAX_IMPORT_BYTES) throw new ImportError('tooLarge')
      const parsed = parseImportedCoverLetter(await file.text())
      const name = parsed.name || t('defaultDocumentName')
      importDocument({ kind: 'cover-letter', ...parsed, name })
      toast.success(tIo('importSuccess', { name }))
    } catch (err) {
      const message = err instanceof ImportError ? tIo(err.code) : tIo('importGenericError')
      toast.error(message)
    }
  }

  const handleLoadSampleClick = () => {
    if (isLetterEmpty) {
      loadSample(locale)
    } else {
      ui.setConfirmSampleOpen(true)
    }
  }

  const handleOpenRename = () => ui.openRename(activeDocument?.name ?? '')
  const handleDelete = () => ui.setDeleteOpen(true)
  const handleImportClick = () => importInputRef.current?.click()

  const documentCommands = useDocumentCommands({
    namespace: NAMESPACE,
    documents,
    activeId,
    onSwitch: switchDocument,
    onCreate: () => createDocument(),
    onDuplicate: () => duplicateDocument(activeId),
    onRename: handleOpenRename,
    onDelete: handleDelete,
  })

  const commandGroups: CommandActionGroup[] = [
    documentCommands.documents,
    {
      heading: tCommand('groupExport'),
      actions: [
        { id: 'pdf', label: tSettings('downloadPdf'), icon: FileDown, shortcut: '⌘S', onSelect: () => settingsPanelRef.current?.downloadPdf() },
        { id: 'word', label: tSettings('downloadWord'), icon: FileText, onSelect: () => settingsPanelRef.current?.downloadWord() },
        { id: 'export-json', label: t('exportCurrent'), icon: Download, onSelect: handleExport },
        { id: 'import', label: t('importFromFile'), icon: Upload, onSelect: handleImportClick },
        { id: 'share', label: t('shareCurrent'), icon: Share2, onSelect: () => ui.setShareOpen(true) },
        { id: 'history', label: tHistory('open'), icon: HistoryIcon, onSelect: () => ui.setHistoryOpen(true) },
        { id: 'track', label: tTrack('trackMenu'), icon: BriefcaseIcon, onSelect: () => ui.setTrackOpen(true) },
      ],
    },
    {
      heading: tCommand('groupEditor'),
      actions: [
        { id: 'undo', label: t('undo'), icon: Undo2, shortcut: '⌘Z', onSelect: undo },
        { id: 'redo', label: t('redo'), icon: Redo2, shortcut: '⌘⇧Z', onSelect: redo },
        { id: 'sample', label: t('loadSample'), icon: Sparkles, onSelect: handleLoadSampleClick },
      ],
    },
    documentCommands.navigation,
  ]

  const header = (
    <EditorHeader
      namespace={NAMESPACE}
      documents={documents}
      activeId={activeId}
      activeName={activeDocument?.name}
      saveStatus={store.saveStatus}
      canUndo={canUndo}
      canRedo={canRedo}
      onUndo={undo}
      onRedo={redo}
      onSwitch={switchDocument}
      onCreate={() => createDocument()}
      onDuplicate={() => duplicateDocument(activeId)}
      onRename={handleOpenRename}
      onExport={handleExport}
      onImportFile={handleImportClick}
      onShare={() => ui.setShareOpen(true)}
      onTrack={() => ui.setTrackOpen(true)}
      onHistory={() => ui.setHistoryOpen(true)}
      onDelete={handleDelete}
      below={<input ref={importInputRef} type="file" accept="application/json,.json" className="hidden" onChange={handleImportFile} />}
      actions={
        !isLetterEmpty && (
          <div className="flex items-center gap-3 text-[13px] text-muted-foreground">
            <button className="hover:text-foreground transition-colors" onClick={handleLoadSampleClick}>
              {t('loadSample')}
            </button>
          </div>
        )
      }
    />
  )

  const form = (
    <>
      {isLetterEmpty && (
        <EditorStartCard namespace={NAMESPACE}>
          <Button size="sm" onClick={handleLoadSampleClick}>
            {t('startCta')}
          </Button>
        </EditorStartCard>
      )}
      <div className="space-y-8">
        <Accordion type="multiple" defaultValue={['personal', 'recipient']} className="rounded-xl border bg-card overflow-hidden">
          <AccordionItem value="personal" className="px-4">
            <AccordionTrigger className="hover:no-underline hover:bg-muted/40 rounded-md transition-colors duration-200">
              <SectionLabel icon={User} label={t('personalData')} />
            </AccordionTrigger>
            <AccordionContent className="space-y-4 pt-1 pb-6">
              <PullFromResumeButton resumes={resumeDocuments} onPull={pullContactFromResume} />
              <PersonalInfoForm data={data.personalInfo} onChange={updatePersonalInfo} />
            </AccordionContent>
          </AccordionItem>

          <AccordionItem value="recipient" className="px-4">
            <AccordionTrigger className="hover:no-underline hover:bg-muted/40 rounded-md transition-colors duration-200">
              <SectionLabel icon={Building2} label={t('recipientSection')} />
            </AccordionTrigger>
            <AccordionContent className="pt-1 pb-6">
              <RecipientForm
                recipient={data.recipient}
                date={data.date}
                subject={data.subject}
                onUpdateRecipient={updateRecipient}
                onUpdateDate={updateDate}
                onUpdateSubject={updateSubject}
              />
            </AccordionContent>
          </AccordionItem>

          <AccordionItem value="greeting" className="px-4">
            <AccordionTrigger className="hover:no-underline hover:bg-muted/40 rounded-md transition-colors duration-200">
              <SectionLabel icon={MessageSquare} label={t('greetingSection')} />
            </AccordionTrigger>
            <AccordionContent className="pt-1 pb-6">
              <GreetingForm value={data.greeting} onChange={updateGreeting} />
            </AccordionContent>
          </AccordionItem>

          <AccordionItem value="body" className="px-4">
            <AccordionTrigger className="hover:no-underline hover:bg-muted/40 rounded-md transition-colors duration-200">
              <SectionLabel icon={AlignLeft} label={t('bodySection')} />
            </AccordionTrigger>
            <AccordionContent className="pt-1 pb-6">
              <BodyParagraphsForm
                paragraphs={data.bodyParagraphs}
                onAdd={addBodyParagraph}
                onUpdate={updateBodyParagraph}
                onRemove={removeBodyParagraph}
                onReorder={reorderBodyParagraphs}
              />
            </AccordionContent>
          </AccordionItem>

          <AccordionItem value="closing" className="px-4 border-b-0">
            <AccordionTrigger className="hover:no-underline hover:bg-muted/40 rounded-md transition-colors duration-200">
              <SectionLabel icon={PenLine} label={t('closingSection')} />
            </AccordionTrigger>
            <AccordionContent className="pt-1 pb-6">
              <ClosingForm
                closing={data.closing}
                signatureName={data.signatureName}
                onUpdateClosing={updateClosing}
                onUpdateSignatureName={updateSignatureName}
              />
            </AccordionContent>
          </AccordionItem>
        </Accordion>
      </div>
    </>
  )

  return (
    <EditorLayout
      namespace={NAMESPACE}
      header={header}
      form={form}
      preview={<CoverLetterPreview data={data} settings={settings} fitNonce={fitNonce} onFit={updateSettings} />}
      settingsPanel={
        <SettingsPanel
          ref={settingsPanelRef}
          settings={settings}
          onUpdate={updateSettings}
          onFitOnePage={() => setFitNonce((n) => n + 1)}
          getWordBlob={() => coverLetterToDocxBlob(data, settings)}
          fileBaseName={slugifyFileName(activeDocument?.name ?? '', 'cover-letter')}
        />
      }
      onFallbackTemplate={() => updateSettings({ template: 'linkedin' })}
      overlays={
        <DocumentOverlays
          namespace={NAMESPACE}
          kind="cover-letter"
          ui={ui}
          store={store}
          data={data}
          settings={settings}
          onLoadSample={() => loadSample(locale)}
          commandGroups={commandGroups}
        />
      }
    />
  )
}
