'use client'

import { useRef, useState } from 'react'
import { toast } from 'sonner'
import { User, Briefcase, GraduationCap, Sparkles, Languages, Award, FolderGit2, GripVertical, Wand2, ChevronUp, ChevronDown, FileText, Plus, Copy, Pencil, Trash2, Check, AlignLeft, Download, Upload, Gauge, ListPlus } from 'lucide-react'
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
import { Spinner } from '@/components/ui/spinner'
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
  experience: { icon: Briefcase, label: 'Experiencia Laboral' },
  education: { icon: GraduationCap, label: 'Educación' },
  skills: { icon: Sparkles, label: 'Habilidades' },
  languages: { icon: Languages, label: 'Idiomas' },
  certifications: { icon: Award, label: 'Certificaciones' },
  projects: { icon: FolderGit2, label: 'Proyectos' },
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
      <div className="min-h-screen flex items-center justify-center">
        <Spinner className="w-8 h-8" />
      </div>
    )
  }

  const FormPanel = (
    <div className="h-full flex flex-col">
      <div className="p-4 md:p-6 border-b bg-card flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-xl font-bold">CVify</h1>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button className="flex items-center gap-1.5 text-sm text-muted-foreground mt-1 hover:text-foreground transition-colors max-w-full">
                <FileText className="w-3.5 h-3.5 shrink-0" />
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
          <div className="flex items-center gap-1 shrink-0">
            <Button
              variant="ghost"
              size="sm"
              className="gap-2 transition-transform duration-200 active:scale-95"
              onClick={() => setAnalysisOpen(true)}
            >
              <Gauge className="w-4 h-4" />
              <span className="hidden sm:inline">Revisar</span>
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="gap-2 transition-transform duration-200 active:scale-95"
              onClick={handleLoadSampleClick}
            >
              <Wand2 className="w-4 h-4" />
              <span className="hidden sm:inline">Cargar ejemplo</span>
            </Button>
          </div>
        )}
      </div>
      <ScrollArea className="flex-1 min-h-0">
        <div className="p-4 md:p-6 pb-24">
          {isResumeEmpty && (
            <div className="item-enter mb-4 p-4 rounded-lg border border-dashed bg-primary/5 flex items-center justify-between gap-3 flex-wrap">
              <div>
                <p className="text-sm font-medium">¿Querés ver la app en acción?</p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Carga un CV de ejemplo con datos reales para probar plantillas y estilos.
                </p>
              </div>
              <Button size="sm" className="gap-2 shrink-0" onClick={handleLoadSampleClick}>
                <Wand2 className="w-4 h-4" />
                Cargar CV de ejemplo
              </Button>
            </div>
          )}
          <Accordion type="multiple" defaultValue={['personal']} className="space-y-3">
            {/* Personal Info - Fixed at top */}
            <AccordionItem value="personal" className="border rounded-lg px-4 bg-card">
              <AccordionTrigger className="hover:no-underline">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                    <User className="w-4 h-4 text-primary" />
                  </div>
                  <span className="font-medium">Datos Personales</span>
                </div>
              </AccordionTrigger>
              <AccordionContent className="pt-2 pb-4">
                <PersonalInfoForm
                  data={data.personalInfo}
                  onChange={updatePersonalInfo}
                />
              </AccordionContent>
            </AccordionItem>

            {/* Professional summary - Fixed, shown near the top of every template */}
            <AccordionItem value="summary" className="border rounded-lg px-4 bg-card">
              <AccordionTrigger className="hover:no-underline">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                    <AlignLeft className="w-4 h-4 text-primary" />
                  </div>
                  <span className="font-medium">Perfil profesional</span>
                  {data.summary.trim() && (
                    <span className="text-xs bg-muted px-2 py-0.5 rounded-full">1</span>
                  )}
                </div>
              </AccordionTrigger>
              <AccordionContent className="pt-2 pb-4">
                <SummaryForm value={data.summary} onChange={updateSummary} />
              </AccordionContent>
            </AccordionItem>

            {/* Draggable Sections */}
            {data.sectionOrder.map((section, index) => {
              const config = SECTION_CONFIG[section]
              const Icon = config.icon
              const count = getSectionCount(section)

              return (
                <AccordionItem
                  key={section}
                  value={section}
                  className={`item-enter relative border rounded-lg px-4 bg-card transition-all duration-200 hover:border-primary/40 ${
                    draggedSectionIndex === index ? 'opacity-50 border-primary' : ''
                  }`}
                  draggable
                  onDragStart={() => handleSectionDragStart(index)}
                  onDragOver={(e) => handleSectionDragOver(e, index)}
                  onDragEnd={handleSectionDragEnd}
                >
                  <AccordionTrigger className="hover:no-underline pr-16">
                    <div className="flex items-center gap-3">
                      <GripVertical className="w-4 h-4 text-muted-foreground cursor-move" />
                      <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                        <Icon className="w-4 h-4 text-primary" />
                      </div>
                      <span className="font-medium">{config.label}</span>
                      {count > 0 && (
                        <span className="text-xs bg-muted px-2 py-0.5 rounded-full">
                          {count}
                        </span>
                      )}
                    </div>
                  </AccordionTrigger>
                  <div className="absolute right-9 top-1/2 -translate-y-1/2 flex items-center">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      aria-label="Mover sección arriba"
                      disabled={index === 0}
                      onClick={() => reorderSections(moveItem(data.sectionOrder, index, index - 1))}
                    >
                      <ChevronUp className="w-4 h-4" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      aria-label="Mover sección abajo"
                      disabled={index === data.sectionOrder.length - 1}
                      onClick={() => reorderSections(moveItem(data.sectionOrder, index, index + 1))}
                    >
                      <ChevronDown className="w-4 h-4" />
                    </Button>
                  </div>
                  <AccordionContent className="pt-2 pb-4">
                    {renderSectionContent(section)}
                  </AccordionContent>
                </AccordionItem>
              )
            })}

            {/* Custom sections - Fixed at the end */}
            <AccordionItem value="custom" className="border rounded-lg px-4 bg-card">
              <AccordionTrigger className="hover:no-underline">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                    <ListPlus className="w-4 h-4 text-primary" />
                  </div>
                  <span className="font-medium">Otras secciones</span>
                  {data.customSections.length > 0 && (
                    <span className="text-xs bg-muted px-2 py-0.5 rounded-full">
                      {data.customSections.length}
                    </span>
                  )}
                </div>
              </AccordionTrigger>
              <AccordionContent className="pt-2 pb-4">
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
      </ScrollArea>
    </div>
  )

  const PreviewPanel = (
    <div className="h-full flex flex-col bg-muted/50">
      <div className="p-4 md:p-6 border-b bg-card no-print">
        <h2 className="text-lg font-semibold">Vista Previa</h2>
        <p className="text-sm text-muted-foreground mt-0.5">
          Tu CV se actualiza en tiempo real
        </p>
      </div>
      <div className="flex-1 min-h-0 overflow-auto p-4 md:p-6 pb-24">
        <div className="max-w-[850px] mx-auto">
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
          <TabsList className="w-full rounded-none border-b bg-card h-12">
            <TabsTrigger value="edit" className="flex-1">
              Editar
            </TabsTrigger>
            <TabsTrigger value="preview" className="flex-1">
              Vista Previa
            </TabsTrigger>
          </TabsList>
          <TabsContent value="edit" className="flex-1 m-0">
            {FormPanel}
          </TabsContent>
          <TabsContent value="preview" className="flex-1 m-0">
            {PreviewPanel}
          </TabsContent>
        </Tabs>
        <SettingsPanel settings={settings} onUpdate={updateSettings} onFitOnePage={() => setFitNonce((n) => n + 1)} />
        {SampleConfirmDialog}
        {DocumentDialogs}
        <ResumeAnalysisDialog open={analysisOpen} onOpenChange={setAnalysisOpen} data={data} settings={settings} />
      </div>
    )
  }

  return (
    <div className="min-h-screen flex">
      {/* Left Panel - Form */}
      <div className="w-1/2 h-screen border-r no-print">
        {FormPanel}
      </div>

      {/* Right Panel - Preview */}
      <div className="w-1/2 h-screen print:w-full">
        {PreviewPanel}
      </div>

      <SettingsPanel settings={settings} onUpdate={updateSettings} onFitOnePage={() => setFitNonce((n) => n + 1)} />
      {SampleConfirmDialog}
      {DocumentDialogs}
      <ResumeAnalysisDialog open={analysisOpen} onOpenChange={setAnalysisOpen} data={data} settings={settings} />
    </div>
  )
}
