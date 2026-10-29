'use client'

import { useRef, useState } from 'react'
import { toast } from 'sonner'
import { useLocale, useTranslations } from 'next-intl'
import { User, Building2, MessageSquare, AlignLeft, PenLine, ChevronDown, Plus, Copy, Pencil, Trash2, Check, Download, Upload, LayoutGrid, LayoutList, Undo2, Redo2, Share2, FileDown, FileText, Sparkles, History as HistoryIcon, Briefcase as BriefcaseIcon } from 'lucide-react'
import { Link, useRouter } from '@/i18n/routing'
import { LogoMark } from '@/components/marketing/logo'
import { trackEvent } from '@/lib/analytics'
import { SaveIndicator } from '@/components/document/save-indicator'
import { useCoverLetterEditor } from '@/hooks/use-cover-letter-editor'
import type { useDocumentStore } from '@/hooks/use-document-store'
import { downloadCoverLetterAsJson, parseImportedCoverLetter, ImportError } from '@/lib/cover-letter-io'
import { coverLetterToDocxBlob } from '@/lib/cover-letter-docx-export'
import dynamic from 'next/dynamic'
import { CommandPalette, type CommandActionGroup } from '@/components/document/command-palette'
import { MAX_IMPORT_BYTES, slugifyFileName } from '@/lib/document-io'
import { useIsMobile } from '@/components/ui/use-mobile'
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Tooltip, TooltipTrigger, TooltipContent } from '@/components/ui/tooltip'
import { ErrorBoundary } from '@/components/error-boundary'
import { PersonalInfoForm } from '@/components/resume/personal-info-form'
import { RecipientForm } from './recipient-form'
import { GreetingForm } from './greeting-form'
import { BodyParagraphsForm } from './body-paragraphs-form'
import { ClosingForm } from './closing-form'
import { PullFromResumeButton } from './pull-from-resume-button'
import { CoverLetterPreview } from './cover-letter-preview'
import { SettingsPanel, type SettingsPanelHandle } from '@/components/resume/settings-panel'
import type { ResumeDocument } from '@/types/document'

const TrackApplicationDialog = dynamic(() => import('@/components/applications/track-application-dialog').then((m) => m.TrackApplicationDialog), { ssr: false })
const HistoryDialog = dynamic(() => import('@/components/document/history-dialog').then((m) => m.HistoryDialog), { ssr: false })
const ShareDialog = dynamic(() => import('@/components/document/share-dialog').then((m) => m.ShareDialog), { ssr: false })
const ShortcutsDialog = dynamic(() => import('@/components/document/shortcuts-dialog').then((m) => m.ShortcutsDialog), { ssr: false })

// A section row header: small icon, sentence-case label — mirrors resume-builder.tsx's SectionLabel.
function SectionLabel({ icon: Icon, label }: { icon: typeof User; label: string }) {
  return (
    <span className="flex items-center gap-2.5">
      <Icon className="w-4 h-4 text-muted-foreground/70 shrink-0" strokeWidth={1.75} />
      <span className="text-[13px] font-medium tracking-tight">{label}</span>
    </span>
  )
}

export function CoverLetterBuilder({ store }: { store: ReturnType<typeof useDocumentStore> }) {
  const isMobile = useIsMobile()
  const locale = useLocale() as 'es' | 'en'
  const t = useTranslations('coverLetter.builder')
  const tGallery = useTranslations('templateGallery')
  const tDashboard = useTranslations('dashboard')
  const tCommon = useTranslations('common')
  const tIo = useTranslations('io')
  const tCommand = useTranslations('editor.commandPalette')
  const tHistory = useTranslations('editor.history')
  const tTrack = useTranslations('applications')
  const tSettings = useTranslations('editor.settings')
  const router = useRouter()
  const [confirmSampleOpen, setConfirmSampleOpen] = useState(false)
  const [renameOpen, setRenameOpen] = useState(false)
  const [renameValue, setRenameValue] = useState('')
  const [deleteDocOpen, setDeleteDocOpen] = useState(false)
  const [shareOpen, setShareOpen] = useState(false)
  const [historyOpen, setHistoryOpen] = useState(false)
  const [trackOpen, setTrackOpen] = useState(false)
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
    renameDocument,
    deleteDocument,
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
      setConfirmSampleOpen(true)
    }
  }

  const handleOpenRename = () => {
    setRenameValue(activeDocument?.name ?? '')
    setRenameOpen(true)
  }

  const handleConfirmRename = () => {
    const name = renameValue.trim()
    if (name) renameDocument(activeId, name)
    setRenameOpen(false)
  }

  // On a phone the whole page (tabs + panels + settings strip) is the one <main>, so the form panel is a plain div.
  const FormRoot = isMobile ? 'div' : 'main'

  const FormPanel = (
    <FormRoot {...(isMobile ? {} : { id: 'main', tabIndex: -1 })} className="h-full flex flex-col bg-background outline-none">
      <div className="px-6 md:px-8 py-5 border-b flex items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="font-editorial flex items-center gap-2 text-[21px] leading-none">
            <Link href="/" aria-label="CVify" className="transition-transform duration-500 ease-[var(--ease-out-expo)] hover:rotate-[-8deg] hover:scale-110">
              <LogoMark className="size-6" />
            </Link>
            CVify
          </h1>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button className="flex items-center gap-1.5 text-[13px] text-muted-foreground mt-2 hover:text-foreground transition-colors max-w-full">
                <span className="truncate">{activeDocument?.name ?? t('defaultDocumentName')}</span>
                <ChevronDown className="w-3.5 h-3.5 shrink-0" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-64">
              <DropdownMenuLabel>{t('myDocuments')}</DropdownMenuLabel>
              <DropdownMenuSeparator />
              {documents.map((doc) => (
                <DropdownMenuItem
                  key={doc.id}
                  onClick={() => switchDocument(doc.id)}
                  className="flex items-center justify-between gap-2"
                >
                  <span className="truncate">{doc.name}</span>
                  {doc.id === activeId && <Check className="w-4 h-4 shrink-0" />}
                </DropdownMenuItem>
              ))}
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => createDocument()}>
                <Plus className="w-4 h-4 mr-2" />
                {t('newDocument')}
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link href="/templates">
                  <LayoutGrid className="w-4 h-4 mr-2" />
                  {tGallery('navLink')}
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link href="/dashboard">
                  <LayoutList className="w-4 h-4 mr-2" />
                  {tDashboard('navLink')}
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => duplicateDocument(activeId)}>
                <Copy className="w-4 h-4 mr-2" />
                {t('duplicateCurrent')}
              </DropdownMenuItem>
              <DropdownMenuItem onClick={handleOpenRename}>
                <Pencil className="w-4 h-4 mr-2" />
                {t('renameCurrent')}
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={handleExport}>
                <Download className="w-4 h-4 mr-2" />
                {t('exportCurrent')}
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => importInputRef.current?.click()}>
                <Upload className="w-4 h-4 mr-2" />
                {t('importFromFile')}
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setShareOpen(true)}>
                <Share2 className="w-4 h-4 mr-2" />
                {t('shareCurrent')}
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setTrackOpen(true)}>
                <BriefcaseIcon className="w-4 h-4 mr-2" />
                {tTrack('trackMenu')}
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setHistoryOpen(true)}>
                <HistoryIcon className="w-4 h-4 mr-2" />
                {tHistory('open')}
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={() => setDeleteDocOpen(true)}
                className="text-destructive focus:text-destructive"
              >
                <Trash2 className="w-4 h-4 mr-2" />
                {t('deleteCurrent')}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <input
            ref={importInputRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={handleImportFile}
          />
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <SaveIndicator status={store.saveStatus} />
          <div className="flex items-center gap-0.5">
            <Tooltip>
              <TooltipTrigger asChild>
                <Button type="button" variant="ghost" size="icon-sm" disabled={!canUndo} onClick={undo} aria-label={t('undo')}>
                  <Undo2 className="w-4 h-4" strokeWidth={1.75} />
                </Button>
              </TooltipTrigger>
              <TooltipContent>{t('undo')}</TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button type="button" variant="ghost" size="icon-sm" disabled={!canRedo} onClick={redo} aria-label={t('redo')}>
                  <Redo2 className="w-4 h-4" strokeWidth={1.75} />
                </Button>
              </TooltipTrigger>
              <TooltipContent>{t('redo')}</TooltipContent>
            </Tooltip>
          </div>
          {!isLetterEmpty && (
            <div className="flex items-center gap-3 text-[13px] text-muted-foreground">
              <button className="hover:text-foreground transition-colors" onClick={handleLoadSampleClick}>
                {t('loadSample')}
              </button>
            </div>
          )}
        </div>
      </div>
      <ScrollArea className="flex-1 min-h-0">
        <div className="px-6 md:px-8 pt-2 pb-32">
          {isLetterEmpty && (
            <div className="chrome-in my-6 rounded-xl bg-card border p-5">
              <p className="text-[15px] font-medium tracking-tight">{t('startTitle')}</p>
              <p className="text-[13px] text-muted-foreground mt-1 mb-4 max-w-xs leading-relaxed">{t('startBody')}</p>
              <Button size="sm" onClick={handleLoadSampleClick}>
                {t('startCta')}
              </Button>
            </div>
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
        </div>
      </ScrollArea>
    </FormRoot>
  )

  const settingsPanel = (
    <SettingsPanel
      ref={settingsPanelRef}
      settings={settings}
      onUpdate={updateSettings}
      onFitOnePage={() => setFitNonce((n) => n + 1)}
      getWordBlob={() => coverLetterToDocxBlob(data, settings)}
      fileBaseName={slugifyFileName(activeDocument?.name ?? '', 'cover-letter')}
    />
  )

  const commandGroups: CommandActionGroup[] = [
    {
      heading: tCommand('groupDocuments'),
      actions: [
        ...documents
          .filter((doc) => doc.id !== activeId)
          .map((doc) => ({
            id: `switch-${doc.id}`,
            label: tCommand('switchTo', { name: doc.name }),
            icon: FileText,
            onSelect: () => switchDocument(doc.id),
          })),
        { id: 'new', label: t('newDocument'), icon: Plus, onSelect: () => createDocument() },
        { id: 'duplicate', label: t('duplicateCurrent'), icon: Copy, onSelect: () => duplicateDocument(activeId) },
        { id: 'rename', label: t('renameCurrent'), icon: Pencil, onSelect: handleOpenRename },
        { id: 'delete', label: t('deleteCurrent'), icon: Trash2, onSelect: () => setDeleteDocOpen(true) },
      ],
    },
    {
      heading: tCommand('groupExport'),
      actions: [
        { id: 'pdf', label: tSettings('downloadPdf'), icon: FileDown, shortcut: '⌘S', onSelect: () => settingsPanelRef.current?.downloadPdf() },
        { id: 'word', label: tSettings('downloadWord'), icon: FileText, onSelect: () => settingsPanelRef.current?.downloadWord() },
        { id: 'export-json', label: t('exportCurrent'), icon: Download, onSelect: handleExport },
        { id: 'import', label: t('importFromFile'), icon: Upload, onSelect: () => importInputRef.current?.click() },
        { id: 'share', label: t('shareCurrent'), icon: Share2, onSelect: () => setShareOpen(true) },
        { id: 'history', label: tHistory('open'), icon: HistoryIcon, onSelect: () => setHistoryOpen(true) },
        { id: 'track', label: tTrack('trackMenu'), icon: BriefcaseIcon, onSelect: () => setTrackOpen(true) },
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
    {
      heading: tCommand('groupNavigation'),
      actions: [
        { id: 'gallery', label: tGallery('navLink'), icon: LayoutGrid, onSelect: () => router.push('/templates') },
        { id: 'dashboard', label: tDashboard('navLink'), icon: LayoutList, onSelect: () => router.push('/dashboard') },
      ],
    },
  ]

  const PreviewPanel = (
    <aside aria-label={t('previewLabel')} className="h-full flex flex-col bg-muted/40">
      <div className="px-6 md:px-8 py-3 border-b bg-background no-print flex items-center justify-between gap-3 min-h-14">
        <div className="flex items-baseline gap-3 shrink-0">
          <span className="eyebrow">{t('previewLabel')}</span>
        </div>
        {!isMobile && settingsPanel}
      </div>
      <div
        className="flex-1 min-h-0 overflow-auto px-6 md:px-10 py-10 md:py-14 pb-24"
        tabIndex={0}
        role="region"
        aria-label={t('previewLabel')}
      >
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
                      updateSettings({ template: 'linkedin' })
                      reset()
                    }}
                  >
                    {t('previewErrorFallback')}
                  </Button>
                </div>
              </div>
            )}
          >
            <CoverLetterPreview data={data} settings={settings} fitNonce={fitNonce} onFit={updateSettings} />
          </ErrorBoundary>
        </div>
      </div>
    </aside>
  )

  const SampleConfirmDialog = (
    <AlertDialog open={confirmSampleOpen} onOpenChange={setConfirmSampleOpen}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{t('sampleConfirmTitle')}</AlertDialogTitle>
          <AlertDialogDescription>{t('sampleConfirmBody')}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{tCommon('cancel')}</AlertDialogCancel>
          <AlertDialogAction onClick={() => loadSample(locale)}>{t('sampleConfirmAction')}</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )

  const DocumentDialogs = (
    <>
      <Dialog open={renameOpen} onOpenChange={setRenameOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('renameDialogTitle')}</DialogTitle>
          </DialogHeader>
          <Input
            value={renameValue}
            onChange={(e) => setRenameValue(e.target.value)}
            placeholder={t('renameDialogPlaceholder')}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleConfirmRename()
            }}
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => setRenameOpen(false)}>{tCommon('cancel')}</Button>
            <Button onClick={handleConfirmRename} disabled={!renameValue.trim()}>{tCommon('save')}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={deleteDocOpen} onOpenChange={setDeleteDocOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('deleteDialogTitle', { name: activeDocument?.name ?? '' })}</AlertDialogTitle>
            <AlertDialogDescription>{t('deleteDialogBody')}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{tCommon('cancel')}</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deleteDocument(activeId)}
              className="bg-destructive text-white hover:bg-destructive/90"
            >
              {tCommon('delete')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )

  if (isMobile) {
    return (
      <main id="main" tabIndex={-1} className="min-h-screen flex flex-col outline-none">
        <Tabs defaultValue="edit" className="flex-1 flex flex-col">
          <nav aria-label={tCommon('editorSections')}>
          <TabsList className="w-full rounded-none border-b bg-background h-12 p-0 gap-0">
            <TabsTrigger
              value="edit"
              className="flex-1 rounded-none border-0 border-b-2 border-transparent -mb-px text-[13px] font-medium text-muted-foreground data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-foreground data-[state=active]:text-foreground"
            >
              {t('editTab')}
            </TabsTrigger>
            <TabsTrigger
              value="preview"
              className="flex-1 rounded-none border-0 border-b-2 border-transparent -mb-px text-[13px] font-medium text-muted-foreground data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-foreground data-[state=active]:text-foreground"
            >
              {t('previewTab')}
            </TabsTrigger>
          </TabsList>
          </nav>
          <TabsContent value="edit" tabIndex={undefined} className="flex-1 m-0">
            {FormPanel}
          </TabsContent>
          <TabsContent value="preview" className="flex-1 m-0">
            {PreviewPanel}
          </TabsContent>
        </Tabs>
        <div className="border-t bg-background px-3 py-2 overflow-x-auto no-print [&_.eyebrow]:hidden">
          {settingsPanel}
        </div>
        {SampleConfirmDialog}
        {DocumentDialogs}
        <ShareDialog open={shareOpen} onOpenChange={setShareOpen} kind="cover-letter" data={data} settings={settings} hasPhoto={data.personalInfo.photo != null} documentId={activeId} />
        <HistoryDialog open={historyOpen} onOpenChange={setHistoryOpen} docId={activeId} currentData={data} onRestore={(restored) => { store.setActiveData(() => restored); toast.success(tHistory('restored')) }} />
        <TrackApplicationDialog open={trackOpen} onOpenChange={setTrackOpen} documents={store.documents} activeDocument={activeDocument} />
        <CommandPalette groups={commandGroups} />
        <ShortcutsDialog />
      </main>
    )
  }

  return (
    <div className="min-h-screen flex">
      <div className="w-[45%] max-w-140 h-screen border-r no-print">
        {FormPanel}
      </div>
      <div className="flex-1 h-screen print:w-full">
        {PreviewPanel}
      </div>
      {SampleConfirmDialog}
      {DocumentDialogs}
      <ShareDialog open={shareOpen} onOpenChange={setShareOpen} kind="cover-letter" data={data} settings={settings} hasPhoto={data.personalInfo.photo != null} documentId={activeId} />
      <HistoryDialog open={historyOpen} onOpenChange={setHistoryOpen} docId={activeId} currentData={data} onRestore={(restored) => { store.setActiveData(() => restored); toast.success(tHistory('restored')) }} />
      <TrackApplicationDialog open={trackOpen} onOpenChange={setTrackOpen} documents={documents.length ? store.documents : []} activeDocument={activeDocument} />
      <CommandPalette groups={commandGroups} />
      <ShortcutsDialog />
    </div>
  )
}
