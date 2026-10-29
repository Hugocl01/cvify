'use client'

import { useMemo, useRef, useState } from 'react'
import { toast } from 'sonner'
import { AnimatePresence, m } from 'motion/react'
import { useLocale, useTranslations } from 'next-intl'
import { User, Briefcase, GraduationCap, Sparkles, Languages, Award, FolderGit2, GripVertical, ChevronUp, ChevronDown, Plus, Copy, Pencil, Trash2, Check, AlignLeft, Download, Upload, ListPlus, LayoutGrid, LayoutList, Undo2, Redo2, Share2, FileDown, FileText, FileSearch, History as HistoryIcon, Target, FileUp, Briefcase as BriefcaseIcon } from 'lucide-react'
import { Link, useRouter } from '@/i18n/routing'
import { LogoMark } from '@/components/marketing/logo'
import { trackEvent } from '@/lib/analytics'
import { usePdfImport } from './import-pdf-button'
import { buildJobLetter } from '@/lib/job-letter'
import { CompletenessMeter } from './completeness-meter'
import type { CompletenessTarget } from '@/lib/completeness'
import { SaveIndicator } from '@/components/document/save-indicator'
import { useResumeEditor } from '@/hooks/use-resume-editor'
import type { useDocumentStore } from '@/hooks/use-document-store'
import { downloadDocumentAsJson, parseImportedResume, ImportError } from '@/lib/resume-io'
import { MAX_IMPORT_BYTES } from '@/lib/document-io'
import dynamic from 'next/dynamic'
import { CommandPalette, type CommandActionGroup } from '@/components/document/command-palette'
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
import { SortableList, SortableRow } from './sortable-list'
import { ErrorBoundary } from '@/components/error-boundary'
import { PersonalInfoForm } from './personal-info-form'
import { SummaryForm } from './summary-form'
import { CustomSectionsForm } from './custom-sections-form'
import { ExperienceForm } from './experience-form'
import { EducationForm } from './education-form'
import { SkillsForm } from './skills-form'
import { LanguagesForm } from './languages-form'
import { CertificationsForm } from './certifications-form'
import { ProjectsForm } from './projects-form'
import { ResumePreview } from './resume-preview'
import { SettingsPanel, type SettingsPanelHandle } from './settings-panel'
import { moveItem } from '@/lib/utils'
import { resumeToDocxBlob } from '@/lib/resume-docx-export'
import { slugifyFileName } from '@/lib/document-io'
import { isBuiltinSection, type SectionOrderItem } from '@/types/resume'

// Dialogs are split out of the editor's main chunk; none of them is needed until the user opens one.
const ResumeAnalysisDialog = dynamic(() => import('./resume-analysis-dialog').then((m) => m.ResumeAnalysisDialog), { ssr: false })
const TrackApplicationDialog = dynamic(() => import('@/components/applications/track-application-dialog').then((m) => m.TrackApplicationDialog), { ssr: false })
const HistoryDialog = dynamic(() => import('@/components/document/history-dialog').then((m) => m.HistoryDialog), { ssr: false })
const JobMatchDialog = dynamic(() => import('./job-match-dialog').then((m) => m.JobMatchDialog), { ssr: false })
const ShareDialog = dynamic(() => import('@/components/document/share-dialog').then((m) => m.ShareDialog), { ssr: false })
const ShortcutsDialog = dynamic(() => import('@/components/document/shortcuts-dialog').then((m) => m.ShortcutsDialog), { ssr: false })

const SECTION_ICONS: Record<SectionOrderItem, typeof Briefcase> = {
  experience: Briefcase,
  education: GraduationCap,
  skills: Sparkles,
  languages: Languages,
  certifications: Award,
  projects: FolderGit2,
  custom: ListPlus,
}

// A section row header: small icon, sentence-case label, count in tabular figures.
function SectionLabel({ icon: Icon, label, count }: { icon: typeof Briefcase; label: string; count?: number }) {
  return (
    <span className="flex items-center gap-2.5">
      <Icon className="w-4 h-4 text-muted-foreground/70 shrink-0" strokeWidth={1.75} />
      <span className="text-[13px] font-medium tracking-tight">{label}</span>
      <AnimatePresence initial={false}>
        {count != null && count > 0 && (
          <m.span
            key={count}
            initial={{ scale: 0.4, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.4, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 500, damping: 22 }}
            className="grid h-[18px] min-w-[18px] place-items-center rounded-full bg-brand-soft px-1 text-[10.5px] font-medium text-brand tabular-nums"
          >
            {count}
          </m.span>
        )}
      </AnimatePresence>
    </span>
  )
}

export function ResumeBuilder({ store }: { store: ReturnType<typeof useDocumentStore> }) {
  const isMobile = useIsMobile()
  const locale = useLocale() as 'es' | 'en'
  const t = useTranslations('editor.builder')
  const tCommon = useTranslations('common')
  const tGallery = useTranslations('templateGallery')
  const tDashboard = useTranslations('dashboard')
  const tSections = useTranslations('editor.sections')
  const tIo = useTranslations('io')
  const tCommand = useTranslations('editor.commandPalette')
  const tHistory = useTranslations('editor.history')
  const tTrack = useTranslations('applications')
  const tJob = useTranslations('editor.jobMatch')
  const tImportPdf = useTranslations('editor.importPdf')
  const pdfImport = usePdfImport(store)
  const tSettings = useTranslations('editor.settings')
  const router = useRouter()
  const SECTION_CONFIG: Record<SectionOrderItem, { icon: typeof Briefcase; label: string }> = useMemo(() => ({
    experience: { icon: SECTION_ICONS.experience, label: tSections('experience') },
    education: { icon: SECTION_ICONS.education, label: tSections('education') },
    skills: { icon: SECTION_ICONS.skills, label: tSections('skills') },
    languages: { icon: SECTION_ICONS.languages, label: tSections('languages') },
    certifications: { icon: SECTION_ICONS.certifications, label: tSections('certifications') },
    projects: { icon: SECTION_ICONS.projects, label: tSections('projects') },
    custom: { icon: SECTION_ICONS.custom, label: tSections('other') },
  }), [tSections])
  const [confirmSampleOpen, setConfirmSampleOpen] = useState(false)
  const [renameOpen, setRenameOpen] = useState(false)
  const [renameValue, setRenameValue] = useState('')
  const [deleteDocOpen, setDeleteDocOpen] = useState(false)
  const [fitNonce, setFitNonce] = useState(0)
  const [analysisOpen, setAnalysisOpen] = useState(false)
  const [shareOpen, setShareOpen] = useState(false)
  const [historyOpen, setHistoryOpen] = useState(false)
  const [trackOpen, setTrackOpen] = useState(false)
  const [jobOpen, setJobOpen] = useState(false)
  // The form's accordions are controlled so the completeness meter can open the part that needs attention.
  const [openTop, setOpenTop] = useState<string[]>(['personal'])
  const [openSections, setOpenSections] = useState<string[]>([])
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
    updateSummary,
    addExperience,
    updateExperience,
    removeExperience,
    reorderExperiences,
    duplicateExperience,
    addEducation,
    updateEducation,
    removeEducation,
    reorderEducation,
    duplicateEducation,
    addSkill,
    removeSkill,
    addLanguage,
    updateLanguage,
    removeLanguage,
    reorderLanguages,
    addCertification,
    updateCertification,
    removeCertification,
    reorderCertifications,
    addProject,
    updateProject,
    removeProject,
    duplicateProject,
    reorderProjects,
    reorderSections,
    addCustomSection,
    updateCustomSectionTitle,
    removeCustomSection,
    reorderCustomSections,
    addCustomItem,
    updateCustomItem,
    removeCustomItem,
    updateSettings,
  } = useResumeEditor(store)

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

  const getSectionCount = (section: SectionOrderItem): number => {
    switch (section) {
      case 'experience': return data.experiences.length
      case 'education': return data.education.length
      case 'skills': return data.skills.length
      case 'languages': return data.languages.length
      case 'certifications': return data.certifications.length
      case 'projects': return data.projects.length
      case 'custom': return data.customSections.length
      default: return 0
    }
  }

  const renderSectionContent = (section: SectionOrderItem) => {
    switch (section) {
      case 'experience':
        return (
          <ExperienceForm
            experiences={data.experiences}
            onAdd={addExperience}
            onUpdate={updateExperience}
            onRemove={removeExperience}
            onDuplicate={duplicateExperience}
            onReorder={reorderExperiences}
          />
        )
      case 'education':
        return (
          <EducationForm
            education={data.education}
            onAdd={addEducation}
            onUpdate={updateEducation}
            onRemove={removeEducation}
            onDuplicate={duplicateEducation}
            onReorder={reorderEducation}
          />
        )
      case 'skills':
        return (
          <SkillsForm
            skills={data.skills}
            onAdd={addSkill}
            onRemove={removeSkill}
          />
        )
      case 'languages':
        return (
          <LanguagesForm
            languages={data.languages}
            onAdd={addLanguage}
            onUpdate={updateLanguage}
            onRemove={removeLanguage}
            onReorder={reorderLanguages}
          />
        )
      case 'certifications':
        return (
          <CertificationsForm
            certifications={data.certifications}
            onAdd={addCertification}
            onUpdate={updateCertification}
            onRemove={removeCertification}
            onReorder={reorderCertifications}
          />
        )
      case 'projects':
        return (
          <ProjectsForm
            projects={data.projects}
            onAdd={addProject}
            onUpdate={updateProject}
            onRemove={removeProject}
            onDuplicate={duplicateProject}
            onReorder={reorderProjects}
          />
        )
      case 'custom':
        return (
          <CustomSectionsForm
            sections={data.customSections}
            contentLanguage={settings.contentLanguage}
            onAddSection={addCustomSection}
            onUpdateTitle={updateCustomSectionTitle}
            onRemoveSection={removeCustomSection}
            onReorderSections={reorderCustomSections}
            onAddItem={addCustomItem}
            onUpdateItem={updateCustomItem}
            onRemoveItem={removeCustomItem}
          />
        )
      default:
        return null
    }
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
              <DropdownMenuItem onClick={pdfImport.pick} disabled={pdfImport.busy}>
                <FileUp className="w-4 h-4 mr-2" />
                {tImportPdf('menu')}
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setShareOpen(true)}>
                <Share2 className="w-4 h-4 mr-2" />
                {t('shareCurrent')}
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setJobOpen(true)}>
                <Target className="w-4 h-4 mr-2" />
                {tJob('open')}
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
          <CompletenessMeter data={data} onJump={jumpTo} />
          {pdfImport.input}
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
          {!isResumeEmpty && (
            <div className="flex items-center gap-3 text-[13px] text-muted-foreground">
              <button
                className="hover:text-foreground transition-colors"
                onClick={() => setAnalysisOpen(true)}
              >
                {t('review')}
              </button>
              <span className="text-border">·</span>
              <button className="hover:text-foreground transition-colors" onClick={() => setJobOpen(true)}>
                {tJob('short')}
              </button>
              <span className="text-border">·</span>
              <button
                className="hover:text-foreground transition-colors"
                onClick={handleLoadSampleClick}
              >
                {t('loadSample')}
              </button>
            </div>
          )}
        </div>
      </div>
      <ScrollArea className="flex-1 min-h-0">
        <div className="px-6 md:px-8 pt-2 pb-32">
          {isResumeEmpty && (
            <div className="chrome-in my-6 rounded-xl bg-card border p-5">
              <p className="text-[15px] font-medium tracking-tight">{t('startTitle')}</p>
              <p className="text-[13px] text-muted-foreground mt-1 mb-4 max-w-xs leading-relaxed">
                {t('startBody')}
              </p>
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
            </div>
          )}
          <div className="space-y-8">
            <Accordion type="multiple" value={openTop} onValueChange={setOpenTop} className="rounded-xl border bg-card overflow-hidden">
              <AccordionItem value="personal" id="acc-personal" className="px-4">
                <AccordionTrigger className="hover:no-underline hover:bg-muted/40 rounded-md transition-colors duration-200">
                  <SectionLabel icon={User} label={tSections('personalData')} />
                </AccordionTrigger>
                <AccordionContent className="pt-1 pb-6">
                  <PersonalInfoForm data={data.personalInfo} onChange={updatePersonalInfo} />
                </AccordionContent>
              </AccordionItem>

              <AccordionItem value="summary" id="acc-summary" className="px-4">
                <AccordionTrigger className="hover:no-underline hover:bg-muted/40 rounded-md transition-colors duration-200">
                  <SectionLabel icon={AlignLeft} label={tSections('summary')} count={data.summary.trim() ? 1 : 0} />
                </AccordionTrigger>
                <AccordionContent className="pt-1 pb-6">
                  <SummaryForm value={data.summary} onChange={updateSummary} />
                </AccordionContent>
              </AccordionItem>
            </Accordion>

            <div>
              <p className="eyebrow px-1 mb-2">{tSections('reorderHint')}</p>
              <SortableList
                items={data.sectionOrder}
                getId={(s) => s}
                getLabel={(s) => SECTION_CONFIG[s].label}
                onReorder={reorderSections}
              >
                <Accordion type="multiple" value={openSections} onValueChange={setOpenSections} className="rounded-xl border bg-card overflow-hidden">
                  {data.sectionOrder.map((section, index) => {
                    const config = SECTION_CONFIG[section]
                    const count = getSectionCount(section)

                    return (
                      <SortableRow
                        key={section}
                        id={section}
                        className={({ isDragging }) =>
                          `${index > 0 ? 'border-t border-border' : ''} ${isDragging ? 'relative z-10 bg-card shadow-lg' : ''}`
                        }
                      >
                        {(drag) => (
                          <AccordionItem value={section} id={`acc-${section}`} className="group relative px-4 border-b-0">
                            <button
                              type="button"
                              aria-label={tSections('dragSection')}
                              className="absolute left-2.5 top-[26px] -translate-y-1/2 z-10 p-1 text-muted-foreground/40 opacity-0 group-hover:opacity-100 transition-opacity cursor-grab touch-none active:scale-90"
                              {...drag.attributes}
                              {...drag.listeners}
                            >
                              <GripVertical className="w-3.5 h-3.5" />
                            </button>
                            <AccordionTrigger className="hover:no-underline hover:bg-muted/40 rounded-md transition-colors duration-200 pr-16 pl-8">
                              <SectionLabel icon={config.icon} label={config.label} count={count} />
                            </AccordionTrigger>
                            <div className="absolute right-8 top-3.5 flex items-center opacity-0 group-hover:opacity-100 transition-opacity">
                              <button
                                type="button"
                                aria-label={tSections('moveSectionUp')}
                                disabled={index === 0}
                                className="grid size-6 place-items-center text-muted-foreground hover:text-foreground disabled:opacity-30 transition-colors active:scale-90"
                                onClick={() => reorderSections(moveItem(data.sectionOrder, index, index - 1))}
                              >
                                <ChevronUp className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                aria-label={tSections('moveSectionDown')}
                                disabled={index === data.sectionOrder.length - 1}
                                className="grid size-6 place-items-center text-muted-foreground hover:text-foreground disabled:opacity-30 transition-colors active:scale-90"
                                onClick={() => reorderSections(moveItem(data.sectionOrder, index, index + 1))}
                              >
                                <ChevronDown className="w-3.5 h-3.5" />
                              </button>
                            </div>
                            <AccordionContent className="pt-1 pb-6">
                              {renderSectionContent(section)}
                            </AccordionContent>
                          </AccordionItem>
                        )}
                      </SortableRow>
                    )
                  })}
                </Accordion>
              </SortableList>
            </div>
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
      breakableSections={data.sectionOrder.filter(isBuiltinSection)}
      onFitOnePage={() => setFitNonce((n) => n + 1)}
      getWordBlob={() => resumeToDocxBlob(data, settings)}
      fileBaseName={slugifyFileName(activeDocument?.name ?? '', 'cv')}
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
        { id: 'import-pdf', label: tImportPdf('menu'), icon: FileUp, onSelect: pdfImport.pick },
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
        { id: 'review', label: t('review'), icon: FileSearch, onSelect: () => setAnalysisOpen(true) },
        { id: 'job', label: tJob('open'), icon: Target, onSelect: () => setJobOpen(true) },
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
          <span className="hidden xl:inline text-[13px] text-muted-foreground">{t('previewLiveHint')}</span>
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
                <p className="text-[13px] text-muted-foreground mt-1 mb-4 leading-relaxed">
                  {t('previewErrorBody')}
                </p>
                <div className="flex items-center justify-center gap-2">
                  <Button size="sm" variant="outline" onClick={reset}>{t('previewErrorRetry')}</Button>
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
            <ResumePreview data={data} settings={settings} fitNonce={fitNonce} onFit={updateSettings} />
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
          <AlertDialogDescription>
            {t('sampleConfirmBody')}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{t('sampleConfirmCancel')}</AlertDialogCancel>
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
            <Button variant="outline" onClick={() => setRenameOpen(false)}>{t('renameDialogCancel')}</Button>
            <Button onClick={handleConfirmRename} disabled={!renameValue.trim()}>{t('renameDialogSave')}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={deleteDocOpen} onOpenChange={setDeleteDocOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('deleteDialogTitle', { name: activeDocument?.name ?? '' })}</AlertDialogTitle>
            <AlertDialogDescription>
              {t('deleteDialogBody')}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('deleteDialogCancel')}</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deleteDocument(activeId)}
              className="bg-destructive text-white hover:bg-destructive/90"
            >
              {t('deleteDialogConfirm')}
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
        <ResumeAnalysisDialog open={analysisOpen} onOpenChange={setAnalysisOpen} data={data} settings={settings} onApplySettings={updateSettings} />
        <ShareDialog open={shareOpen} onOpenChange={setShareOpen} kind="resume" data={data} settings={settings} hasPhoto={data.personalInfo.photo != null} documentId={activeId} />
        <HistoryDialog open={historyOpen} onOpenChange={setHistoryOpen} docId={activeId} currentData={data} onRestore={(restored) => { store.setActiveData(() => restored); toast.success(tHistory('restored')) }} />
        <TrackApplicationDialog open={trackOpen} onOpenChange={setTrackOpen} documents={store.documents} activeDocument={activeDocument} />
        <JobMatchDialog key={activeId} open={jobOpen} onOpenChange={setJobOpen} docId={activeId} data={data} onAddSkill={addSkill} onCreateLetter={handleCreateLetter} />
        <CommandPalette groups={commandGroups} />
        <ShortcutsDialog />
      </main>
    )
  }

  return (
    <div className="min-h-screen flex">
      {/* Left Panel - Form */}
      <div className="w-[45%] max-w-140 h-screen border-r no-print">
        {FormPanel}
      </div>

      {/* Right Panel - Preview */}
      <div className="flex-1 h-screen print:w-full">
        {PreviewPanel}
      </div>

      {SampleConfirmDialog}
      {DocumentDialogs}
      <ResumeAnalysisDialog open={analysisOpen} onOpenChange={setAnalysisOpen} data={data} settings={settings} onApplySettings={updateSettings} />
      <ShareDialog open={shareOpen} onOpenChange={setShareOpen} kind="resume" data={data} settings={settings} hasPhoto={data.personalInfo.photo != null} documentId={activeId} />
      <HistoryDialog open={historyOpen} onOpenChange={setHistoryOpen} docId={activeId} currentData={data} onRestore={(restored) => { store.setActiveData(() => restored); toast.success(tHistory('restored')) }} />
      <TrackApplicationDialog open={trackOpen} onOpenChange={setTrackOpen} documents={documents.length ? store.documents : []} activeDocument={activeDocument} />
      <JobMatchDialog key={activeId} open={jobOpen} onOpenChange={setJobOpen} docId={activeId} data={data} onAddSkill={addSkill} onCreateLetter={handleCreateLetter} />
      <CommandPalette groups={commandGroups} />
      <ShortcutsDialog />
    </div>
  )
}
