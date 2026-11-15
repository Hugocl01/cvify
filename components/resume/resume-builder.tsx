'use client'

import { useRef, useState } from 'react'
import { toast } from 'sonner'
import dynamic from 'next/dynamic'
import { useLocale, useTranslations } from 'next-intl'
import { Sparkles, Download, Upload, Undo2, Redo2, Share2, FileDown, FileText, FileSearch, History as HistoryIcon, Target, FileUp, Briefcase as BriefcaseIcon } from 'lucide-react'
import { trackEvent } from '@/lib/analytics'
import { usePdfImport } from './import-pdf-button'
import { buildJobLetter } from '@/lib/job-letter'
import { CompletenessMeter } from './completeness-meter'
import type { CompletenessTarget } from '@/lib/completeness'
import { useResumeEditor } from '@/hooks/use-resume-editor'
import type { useDocumentStore } from '@/hooks/use-document-store'
import { downloadDocumentAsJson, parseImportedResume, ImportError } from '@/lib/resume-io'
import { MAX_IMPORT_BYTES, slugifyFileName } from '@/lib/document-io'
import type { CommandActionGroup } from '@/components/document/command-palette'
import { useDocumentCommands } from '@/components/document/document-commands'
import { DocumentOverlays } from '@/components/document/document-overlays'
import { EditorHeader } from '@/components/document/editor-header'
import { EditorLayout } from '@/components/document/editor-layout'
import { EditorStartCard } from '@/components/document/editor-start-card'
import { useDocumentUi } from '@/components/document/use-document-ui'
import { Button } from '@/components/ui/button'
import { DropdownMenuItem } from '@/components/ui/dropdown-menu'
import { ResumeFormSections } from './resume-form-sections'
import { ResumePreview } from './resume-preview'
import { SettingsPanel, type SettingsPanelHandle } from './settings-panel'
import { resumeToDocxBlob } from '@/lib/resume-docx-export'
import { isBuiltinSection } from '@/types/resume'

// Dialogs are split out of the editor's main chunk; none of them is needed until the user opens one.
const ResumeAnalysisDialog = dynamic(() => import('./resume-analysis-dialog').then((m) => m.ResumeAnalysisDialog), { ssr: false })
const JobMatchDialog = dynamic(() => import('./job-match-dialog').then((m) => m.JobMatchDialog), { ssr: false })

const NAMESPACE = 'editor.builder'

export function ResumeBuilder({ store }: { store: ReturnType<typeof useDocumentStore> }) {
  const locale = useLocale() as 'es' | 'en'
  const t = useTranslations(NAMESPACE)
  const tIo = useTranslations('io')
  const tCommand = useTranslations('editor.commandPalette')
  const tHistory = useTranslations('editor.history')
  const tTrack = useTranslations('applications')
  const tJob = useTranslations('editor.jobMatch')
  const tImportPdf = useTranslations('editor.importPdf')
  const tSettings = useTranslations('editor.settings')
  const pdfImport = usePdfImport(store)
  const ui = useDocumentUi()
  const [fitNonce, setFitNonce] = useState(0)
  const [analysisOpen, setAnalysisOpen] = useState(false)
  const [jobOpen, setJobOpen] = useState(false)
  // The form's accordions are controlled so the completeness meter can open the part that needs attention.
  const [openTop, setOpenTop] = useState<string[]>(['personal'])
  const [openSections, setOpenSections] = useState<string[]>([])
  const editor = useResumeEditor(store)
  const { data, settings, documents, activeId, switchDocument, createDocument, importDocument, duplicateDocument, undo, redo, canUndo, canRedo, loadSample, addSkill, updateSettings } = editor

  const importInputRef = useRef<HTMLInputElement>(null)
  const settingsPanelRef = useRef<SettingsPanelHandle>(null)

  const isResumeEmpty = data.personalInfo.fullName.trim() === '' && data.experiences.length === 0
  const activeDocument = documents.find((doc) => doc.id === activeId)

  const handleExport = () => {
    trackEvent('document_exported', { format: 'json' })
    if (activeDocument) downloadDocumentAsJson(activeDocument)
  }

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    try {
      if (file.size > MAX_IMPORT_BYTES) throw new ImportError('tooLarge')
      const text = await file.text()
      const parsed = parseImportedResume(text, locale)
      trackEvent('document_imported', { source: text.includes('"basics"') && !text.includes('"app"') ? 'json-resume' : 'cvify-json' })
      const name = parsed.name || tIo('importedDocumentName')
      importDocument({ ...parsed, name })
      toast.success(tIo('importSuccess', { name }))
    } catch (err) {
      const message = err instanceof ImportError ? tIo(err.code) : tIo('importGenericError')
      toast.error(message)
    }
  }

  // A cover letter draft for a posting, built from this CV, as a new document (the editor switches to it).
  const handleCreateLetter = ({ posting, company, role }: { posting: string; company: string; role: string }) => {
    const letter = buildJobLetter({ data, language: settings.contentLanguage, posting, company, role })
    importDocument({ kind: 'cover-letter', name: company.trim() ? tJob('letterName', { company: company.trim() }) : tJob('letterNameFallback'), data: letter, settings })
    toast.success(tJob('letterCreated'))
  }

  const jumpTo = (target: CompletenessTarget) => {
    if (target === 'personal' || target === 'summary') setOpenTop((open) => (open.includes(target) ? open : [...open, target]))
    else setOpenSections((open) => (open.includes(target) ? open : [...open, target]))
    // Wait for the accordion to open before scrolling to it.
    setTimeout(() => document.getElementById(`acc-${target}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 250)
  }

  const handleLoadSampleClick = () => {
    if (isResumeEmpty) {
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
        { id: 'import-pdf', label: tImportPdf('menu'), icon: FileUp, onSelect: pdfImport.pick },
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
        { id: 'review', label: t('review'), icon: FileSearch, onSelect: () => setAnalysisOpen(true) },
        { id: 'job', label: tJob('open'), icon: Target, onSelect: () => setJobOpen(true) },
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
      afterImport={
        <DropdownMenuItem onClick={pdfImport.pick} disabled={pdfImport.busy}>
          <FileUp className="w-4 h-4" />
          {tImportPdf('menu')}
        </DropdownMenuItem>
      }
      afterShare={
        <DropdownMenuItem onClick={() => setJobOpen(true)}>
          <Target className="w-4 h-4" />
          {tJob('open')}
        </DropdownMenuItem>
      }
      below={
        <>
          <CompletenessMeter data={data} onJump={jumpTo} />
          {pdfImport.input}
          <input ref={importInputRef} type="file" accept="application/json,.json" className="hidden" onChange={handleImportFile} />
        </>
      }
      actions={
        !isResumeEmpty && (
          <div className="flex items-center gap-3 text-[13px] text-muted-foreground">
            <button className="hover:text-foreground transition-colors" onClick={() => setAnalysisOpen(true)}>
              {t('review')}
            </button>
            <span className="text-border">·</span>
            <button className="hover:text-foreground transition-colors" onClick={() => setJobOpen(true)}>
              {tJob('short')}
            </button>
            <span className="text-border">·</span>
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
      {isResumeEmpty && (
        <EditorStartCard namespace={NAMESPACE}>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" onClick={handleLoadSampleClick}>
              {t('startCta')}
            </Button>
            <Button size="sm" variant="outline" onClick={pdfImport.pick} disabled={pdfImport.busy}>
              <FileUp />
              {tImportPdf('cta')}
            </Button>
          </div>
          <p className="mt-3 max-w-sm text-[11.5px] leading-relaxed text-muted-foreground">{tImportPdf('hint')}</p>
        </EditorStartCard>
      )}
      <ResumeFormSections editor={editor} openTop={openTop} onOpenTopChange={setOpenTop} openSections={openSections} onOpenSectionsChange={setOpenSections} />
    </>
  )

  return (
    <EditorLayout
      namespace={NAMESPACE}
      header={header}
      form={form}
      preview={<ResumePreview data={data} settings={settings} fitNonce={fitNonce} onFit={updateSettings} />}
      showLiveHint
      settingsPanel={
        <SettingsPanel
          ref={settingsPanelRef}
          settings={settings}
          onUpdate={updateSettings}
          breakableSections={data.sectionOrder.filter(isBuiltinSection)}
          onFitOnePage={() => setFitNonce((n) => n + 1)}
          getWordBlob={() => resumeToDocxBlob(data, settings)}
          fileBaseName={slugifyFileName(activeDocument?.name ?? '', 'cv')}
        />
      }
      onFallbackTemplate={() => updateSettings({ template: 'linkedin' })}
      overlays={
        <DocumentOverlays
          namespace={NAMESPACE}
          kind="resume"
          ui={ui}
          store={store}
          data={data}
          settings={settings}
          onLoadSample={() => loadSample(locale)}
          commandGroups={commandGroups}
        >
          <ResumeAnalysisDialog open={analysisOpen} onOpenChange={setAnalysisOpen} data={data} settings={settings} onApplySettings={updateSettings} />
          <JobMatchDialog key={activeId} open={jobOpen} onOpenChange={setJobOpen} docId={activeId} data={data} onAddSkill={addSkill} onCreateLetter={handleCreateLetter} />
        </DocumentOverlays>
      }
    />
  )
}
