'use client'

import { useRef, useState } from 'react'
import { toast } from 'sonner'
import { User, Briefcase, GraduationCap, Sparkles, Languages, Award, FolderGit2, GripVertical, ChevronUp, ChevronDown, Plus, Copy, Pencil, Trash2, Check, AlignLeft, Download, Upload, ListPlus } from 'lucide-react'
import { useResumeStore } from '@/hooks/use-resume-store'
import { downloadDocumentAsJson, parseImportedResume } from '@/lib/resume-io'
import { ResumeAnalysisDialog } from './resume-analysis-dialog'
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
import { SettingsPanel } from './settings-panel'
import { moveItem } from '@/lib/utils'
import type { SectionType } from '@/types/resume'

const SECTION_CONFIG: Record<SectionType, { icon: typeof Briefcase; label: string }> = {
  experience: { icon: Briefcase, label: 'Experiencia' },
  education: { icon: GraduationCap, label: 'Educación' },
  skills: { icon: Sparkles, label: 'Habilidades' },
  languages: { icon: Languages, label: 'Idiomas' },
  certifications: { icon: Award, label: 'Certificaciones' },
  projects: { icon: FolderGit2, label: 'Proyectos' },
}

// A section row header: small icon, sentence-case label, count in tabular figures.
function SectionLabel({ icon: Icon, label, count }: { icon: typeof Briefcase; label: string; count?: number }) {
  return (
    <span className="flex items-center gap-2.5">
      <Icon className="w-4 h-4 text-muted-foreground/70 shrink-0" strokeWidth={1.75} />
      <span className="text-[13px] font-medium tracking-tight">{label}</span>
      {count != null && count > 0 && (
        <span className="text-[11px] text-muted-foreground tabular-nums">{count}</span>
      )}
    </span>
  )
}

export function ResumeBuilder() {
  const isMobile = useIsMobile()
  const [draggedSectionIndex, setDraggedSectionIndex] = useState<number | null>(null)
  const [confirmSampleOpen, setConfirmSampleOpen] = useState(false)
  const [renameOpen, setRenameOpen] = useState(false)
  const [renameValue, setRenameValue] = useState('')
  const [deleteDocOpen, setDeleteDocOpen] = useState(false)
  const [fitNonce, setFitNonce] = useState(0)
  const [analysisOpen, setAnalysisOpen] = useState(false)
  const {
    data,
    settings,
    isLoaded,
    documents,
    activeId,
    switchDocument,
    createDocument,
    importDocument,
    duplicateDocument,
    renameDocument,
    deleteDocument,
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
    addCertification,
    updateCertification,
    removeCertification,
    addProject,
    updateProject,
    removeProject,
    duplicateProject,
    reorderSections,
    addCustomSection,
    updateCustomSectionTitle,
    removeCustomSection,
    moveCustomSection,
    addCustomItem,
    updateCustomItem,
    removeCustomItem,
    updateSettings,
  } = useResumeStore()

  const importInputRef = useRef<HTMLInputElement>(null)

  const isResumeEmpty = data.personalInfo.fullName.trim() === '' && data.experiences.length === 0
  const activeDocument = documents.find((doc) => doc.id === activeId)

  const handleExport = () => {
    if (activeDocument) downloadDocumentAsJson(activeDocument)
  }

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    try {
      const parsed = parseImportedResume(await file.text())
      importDocument(parsed)
      toast.success(`"${parsed.name}" importado`)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'No se pudo importar el archivo.')
    }
  }

  const handleLoadSampleClick = () => {
    if (isResumeEmpty) {
      loadSample()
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

  const handleSectionDragStart = (index: number) => {
    setDraggedSectionIndex(index)
  }

  const handleSectionDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault()
    if (draggedSectionIndex === null || draggedSectionIndex === index) return
    
    const newOrder = [...data.sectionOrder]
    const draggedItem = newOrder[draggedSectionIndex]
    newOrder.splice(draggedSectionIndex, 1)
    newOrder.splice(index, 0, draggedItem)
    reorderSections(newOrder)
    setDraggedSectionIndex(index)
  }

  const handleSectionDragEnd = () => {
    setDraggedSectionIndex(null)
  }

  const getSectionCount = (section: SectionType): number => {
    switch (section) {
      case 'experience': return data.experiences.length
      case 'education': return data.education.length
      case 'skills': return data.skills.length
      case 'languages': return data.languages.length
      case 'certifications': return data.certifications.length
      case 'projects': return data.projects.length
      default: return 0
    }
  }

  const renderSectionContent = (section: SectionType) => {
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
          />
        )
      case 'certifications':
        return (
          <CertificationsForm
            certifications={data.certifications}
            onAdd={addCertification}
            onUpdate={updateCertification}
            onRemove={removeCertification}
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
          />
        )
      default:
        return null
    }
  }

  if (!isLoaded) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <span className="font-editorial text-lg text-muted-foreground animate-pulse">CVify</span>
      </div>
    )
  }

  const FormPanel = (
    <div className="h-full flex flex-col bg-background">
      <div className="px-6 md:px-8 py-5 border-b flex items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="font-editorial text-[21px] leading-none">CVify</h1>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button className="flex items-center gap-1.5 text-[13px] text-muted-foreground mt-2 hover:text-foreground transition-colors max-w-full">
                <span className="truncate">{activeDocument?.name ?? 'Mi CV'}</span>
                <ChevronDown className="w-3.5 h-3.5 shrink-0" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-64">
              <DropdownMenuLabel>Mis CVs</DropdownMenuLabel>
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
              <DropdownMenuItem onClick={createDocument}>
                <Plus className="w-4 h-4 mr-2" />
                Nuevo CV
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => duplicateDocument(activeId)}>
                <Copy className="w-4 h-4 mr-2" />
                Duplicar actual
              </DropdownMenuItem>
              <DropdownMenuItem onClick={handleOpenRename}>
                <Pencil className="w-4 h-4 mr-2" />
                Renombrar actual
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={handleExport}>
                <Download className="w-4 h-4 mr-2" />
                Exportar actual (.json)
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => importInputRef.current?.click()}>
                <Upload className="w-4 h-4 mr-2" />
                Importar desde archivo
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={() => setDeleteDocOpen(true)}
                className="text-destructive focus:text-destructive"
              >
                <Trash2 className="w-4 h-4 mr-2" />
                Eliminar actual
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
        {!isResumeEmpty && (
          <div className="flex items-center gap-3 shrink-0 text-[13px] text-muted-foreground">
            <button
              className="hover:text-foreground transition-colors"
              onClick={() => setAnalysisOpen(true)}
            >
              Revisar
            </button>
            <span className="text-border">·</span>
            <button
              className="hover:text-foreground transition-colors"
              onClick={handleLoadSampleClick}
            >
              Cargar ejemplo
            </button>
          </div>
        )}
      </div>
      <ScrollArea className="flex-1 min-h-0">
        <div className="px-6 md:px-8 pt-2 pb-32">
          {isResumeEmpty && (
            <div className="chrome-in my-6 rounded-xl bg-card border p-5">
              <p className="text-[15px] font-medium tracking-tight">Empezá tu CV</p>
              <p className="text-[13px] text-muted-foreground mt-1 mb-4 max-w-xs leading-relaxed">
                Completá tus datos, o cargá un ejemplo con datos reales para explorar las plantillas.
              </p>
              <Button size="sm" onClick={handleLoadSampleClick}>
                Cargar CV de ejemplo
              </Button>
            </div>
          )}
          <div className="space-y-6">
            <Accordion type="multiple" defaultValue={['personal']} className="rounded-xl border bg-card overflow-hidden">
              <AccordionItem value="personal" className="px-4">
                <AccordionTrigger className="hover:no-underline">
                  <SectionLabel icon={User} label="Datos personales" />
                </AccordionTrigger>
                <AccordionContent>
                  <PersonalInfoForm data={data.personalInfo} onChange={updatePersonalInfo} />
                </AccordionContent>
              </AccordionItem>

              <AccordionItem value="summary" className="px-4">
                <AccordionTrigger className="hover:no-underline">
                  <SectionLabel icon={AlignLeft} label="Perfil profesional" count={data.summary.trim() ? 1 : 0} />
                </AccordionTrigger>
                <AccordionContent>
                  <SummaryForm value={data.summary} onChange={updateSummary} />
                </AccordionContent>
              </AccordionItem>
            </Accordion>

            <div>
              <p className="eyebrow px-1 mb-2">Secciones — arrastrá para reordenar</p>
              <Accordion type="multiple" className="rounded-xl border bg-card overflow-hidden">
                {data.sectionOrder.map((section, index) => {
                  const config = SECTION_CONFIG[section]
                  const count = getSectionCount(section)

                  return (
                    <AccordionItem
                      key={section}
                      value={section}
                      className={`group relative px-4 transition-opacity ${
                        draggedSectionIndex === index ? 'opacity-40' : ''
                      }`}
                      draggable
                      onDragStart={() => handleSectionDragStart(index)}
                      onDragOver={(e) => handleSectionDragOver(e, index)}
                      onDragEnd={handleSectionDragEnd}
                    >
                      <AccordionTrigger className="hover:no-underline pr-16 pl-4">
                        <GripVertical className="absolute left-0.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground/40 opacity-0 group-hover:opacity-100 transition-opacity cursor-grab" />
                        <SectionLabel icon={config.icon} label={config.label} count={count} />
                      </AccordionTrigger>
                      <div className="absolute right-8 top-3.5 flex items-center opacity-0 group-hover:opacity-100 transition-opacity">
                        <button
                          type="button"
                          aria-label="Mover sección arriba"
                          disabled={index === 0}
                          className="p-1 text-muted-foreground hover:text-foreground disabled:opacity-30 transition-colors"
                          onClick={() => reorderSections(moveItem(data.sectionOrder, index, index - 1))}
                        >
                          <ChevronUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          aria-label="Mover sección abajo"
                          disabled={index === data.sectionOrder.length - 1}
                          className="p-1 text-muted-foreground hover:text-foreground disabled:opacity-30 transition-colors"
                          onClick={() => reorderSections(moveItem(data.sectionOrder, index, index + 1))}
                        >
                          <ChevronDown className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <AccordionContent>
                        {renderSectionContent(section)}
                      </AccordionContent>
                    </AccordionItem>
                  )
                })}
              </Accordion>
            </div>

            <Accordion type="multiple" className="rounded-xl border bg-card overflow-hidden">
              <AccordionItem value="custom" className="px-4">
                <AccordionTrigger className="hover:no-underline">
                  <SectionLabel icon={ListPlus} label="Otras secciones" count={data.customSections.length} />
                </AccordionTrigger>
                <AccordionContent>
                  <CustomSectionsForm
                    sections={data.customSections}
                    onAddSection={addCustomSection}
                    onUpdateTitle={updateCustomSectionTitle}
                    onRemoveSection={removeCustomSection}
                    onMoveSection={moveCustomSection}
                    onAddItem={addCustomItem}
                    onUpdateItem={updateCustomItem}
                    onRemoveItem={removeCustomItem}
                  />
                </AccordionContent>
              </AccordionItem>
            </Accordion>
          </div>
        </div>
      </ScrollArea>
    </div>
  )

  const settingsPanel = (
    <SettingsPanel settings={settings} onUpdate={updateSettings} onFitOnePage={() => setFitNonce((n) => n + 1)} />
  )

  const PreviewPanel = (
    <div className="h-full flex flex-col bg-muted/40">
      <div className="px-6 md:px-8 py-3 border-b bg-background no-print flex items-center justify-between gap-3 min-h-14">
        <div className="flex items-baseline gap-3 shrink-0">
          <span className="eyebrow">Vista previa</span>
          <span className="hidden xl:inline text-[13px] text-muted-foreground">se actualiza mientras escribís</span>
        </div>
        {!isMobile && settingsPanel}
      </div>
      <div className="flex-1 min-h-0 overflow-auto px-6 md:px-10 py-10 md:py-14 pb-24">
        <div className="max-w-[820px] mx-auto">
          <ResumePreview data={data} settings={settings} fitNonce={fitNonce} onFit={updateSettings} />
        </div>
      </div>
    </div>
  )

  const SampleConfirmDialog = (
    <AlertDialog open={confirmSampleOpen} onOpenChange={setConfirmSampleOpen}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Reemplazar los datos actuales</AlertDialogTitle>
          <AlertDialogDescription>
            Esto va a reemplazar el CV que estás editando con datos de ejemplo. No se puede deshacer.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancelar</AlertDialogCancel>
          <AlertDialogAction onClick={loadSample}>Cargar ejemplo</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )

  const DocumentDialogs = (
    <>
      <Dialog open={renameOpen} onOpenChange={setRenameOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Renombrar CV</DialogTitle>
          </DialogHeader>
          <Input
            value={renameValue}
            onChange={(e) => setRenameValue(e.target.value)}
            placeholder="Nombre del CV"
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleConfirmRename()
            }}
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => setRenameOpen(false)}>Cancelar</Button>
            <Button onClick={handleConfirmRename} disabled={!renameValue.trim()}>Guardar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={deleteDocOpen} onOpenChange={setDeleteDocOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Eliminar &quot;{activeDocument?.name}&quot;</AlertDialogTitle>
            <AlertDialogDescription>
              Se va a borrar este CV de forma permanente. No se puede deshacer.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deleteDocument(activeId)}
              className="bg-destructive text-white hover:bg-destructive/90"
            >
              Eliminar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )

  if (isMobile) {
    return (
      <div className="min-h-screen flex flex-col">
        <Tabs defaultValue="edit" className="flex-1 flex flex-col">
          <TabsList className="w-full rounded-none border-b bg-background h-12 p-0 gap-0">
            <TabsTrigger
              value="edit"
              className="flex-1 rounded-none border-0 border-b-2 border-transparent -mb-px text-[13px] font-medium text-muted-foreground data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-foreground data-[state=active]:text-foreground"
            >
              Editar
            </TabsTrigger>
            <TabsTrigger
              value="preview"
              className="flex-1 rounded-none border-0 border-b-2 border-transparent -mb-px text-[13px] font-medium text-muted-foreground data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-foreground data-[state=active]:text-foreground"
            >
              Vista previa
            </TabsTrigger>
          </TabsList>
          <TabsContent value="edit" className="flex-1 m-0">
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
        <ResumeAnalysisDialog open={analysisOpen} onOpenChange={setAnalysisOpen} data={data} settings={settings} />
      </div>
    )
  }

  return (
    <div className="min-h-screen flex">
      {/* Left Panel - Form */}
      <div className="w-[45%] max-w-[560px] h-screen border-r no-print">
        {FormPanel}
      </div>

      {/* Right Panel - Preview */}
      <div className="flex-1 h-screen print:w-full">
        {PreviewPanel}
      </div>

      {SampleConfirmDialog}
      {DocumentDialogs}
      <ResumeAnalysisDialog open={analysisOpen} onOpenChange={setAnalysisOpen} data={data} settings={settings} />
    </div>
  )
}
