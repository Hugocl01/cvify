'use client'

import { useMemo } from 'react'
import { useTranslations } from 'next-intl'
import { User, Briefcase, GraduationCap, Sparkles, Languages, Award, FolderGit2, GripVertical, ChevronUp, ChevronDown, AlignLeft, ListPlus, type LucideIcon } from 'lucide-react'
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion'
import { SectionLabel } from '@/components/document/section-label'
import type { useResumeEditor } from '@/hooks/use-resume-editor'
import { moveItem } from '@/lib/utils'
import type { SectionOrderItem } from '@/types/resume'
import { SortableList, SortableRow } from './sortable-list'
import { PersonalInfoForm } from './personal-info-form'
import { SummaryForm } from './summary-form'
import { CustomSectionsForm } from './custom-sections-form'
import { ExperienceForm } from './experience-form'
import { EducationForm } from './education-form'
import { SkillsForm } from './skills-form'
import { LanguagesForm } from './languages-form'
import { CertificationsForm } from './certifications-form'
import { ProjectsForm } from './projects-form'

const SECTION_ICONS: Record<SectionOrderItem, LucideIcon> = {
  experience: Briefcase,
  education: GraduationCap,
  skills: Sparkles,
  languages: Languages,
  certifications: Award,
  projects: FolderGit2,
  custom: ListPlus,
}

interface ResumeFormSectionsProps {
  editor: ReturnType<typeof useResumeEditor>
  // The accordions are controlled so the completeness meter can open the part that needs attention.
  openTop: string[]
  onOpenTopChange: (open: string[]) => void
  openSections: string[]
  onOpenSectionsChange: (open: string[]) => void
}

/** The CV form: personal data and summary, then the reorderable sections, each in its own accordion. */
export function ResumeFormSections({ editor, openTop, onOpenTopChange, openSections, onOpenSectionsChange }: ResumeFormSectionsProps) {
  const tSections = useTranslations('editor.sections')
  const { data, settings } = editor

  const sectionLabels: Record<SectionOrderItem, string> = useMemo(
    () => ({
      experience: tSections('experience'),
      education: tSections('education'),
      skills: tSections('skills'),
      languages: tSections('languages'),
      certifications: tSections('certifications'),
      projects: tSections('projects'),
      custom: tSections('other'),
    }),
    [tSections],
  )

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
            onAdd={editor.addExperience}
            onUpdate={editor.updateExperience}
            onRemove={editor.removeExperience}
            onDuplicate={editor.duplicateExperience}
            onReorder={editor.reorderExperiences}
          />
        )
      case 'education':
        return (
          <EducationForm
            education={data.education}
            onAdd={editor.addEducation}
            onUpdate={editor.updateEducation}
            onRemove={editor.removeEducation}
            onDuplicate={editor.duplicateEducation}
            onReorder={editor.reorderEducation}
          />
        )
      case 'skills':
        return <SkillsForm skills={data.skills} onAdd={editor.addSkill} onRemove={editor.removeSkill} />
      case 'languages':
        return (
          <LanguagesForm
            languages={data.languages}
            onAdd={editor.addLanguage}
            onUpdate={editor.updateLanguage}
            onRemove={editor.removeLanguage}
            onReorder={editor.reorderLanguages}
          />
        )
      case 'certifications':
        return (
          <CertificationsForm
            certifications={data.certifications}
            onAdd={editor.addCertification}
            onUpdate={editor.updateCertification}
            onRemove={editor.removeCertification}
            onReorder={editor.reorderCertifications}
          />
        )
      case 'projects':
        return (
          <ProjectsForm
            projects={data.projects}
            onAdd={editor.addProject}
            onUpdate={editor.updateProject}
            onRemove={editor.removeProject}
            onDuplicate={editor.duplicateProject}
            onReorder={editor.reorderProjects}
          />
        )
      case 'custom':
        return (
          <CustomSectionsForm
            sections={data.customSections}
            contentLanguage={settings.contentLanguage}
            onAddSection={editor.addCustomSection}
            onUpdateTitle={editor.updateCustomSectionTitle}
            onRemoveSection={editor.removeCustomSection}
            onReorderSections={editor.reorderCustomSections}
            onAddItem={editor.addCustomItem}
            onUpdateItem={editor.updateCustomItem}
            onRemoveItem={editor.removeCustomItem}
          />
        )
      default:
        return null
    }
  }

  return (
    <div className="space-y-8">
      <Accordion type="multiple" value={openTop} onValueChange={onOpenTopChange} className="rounded-xl border bg-card overflow-hidden">
        <AccordionItem value="personal" id="acc-personal" className="px-4">
          <AccordionTrigger className="hover:no-underline hover:bg-muted/40 rounded-md transition-colors duration-200">
            <SectionLabel icon={User} label={tSections('personalData')} />
          </AccordionTrigger>
          <AccordionContent className="pt-1 pb-6">
            <PersonalInfoForm data={data.personalInfo} onChange={editor.updatePersonalInfo} />
          </AccordionContent>
        </AccordionItem>

        <AccordionItem value="summary" id="acc-summary" className="px-4">
          <AccordionTrigger className="hover:no-underline hover:bg-muted/40 rounded-md transition-colors duration-200">
            <SectionLabel icon={AlignLeft} label={tSections('summary')} count={data.summary.trim() ? 1 : 0} />
          </AccordionTrigger>
          <AccordionContent className="pt-1 pb-6">
            <SummaryForm value={data.summary} onChange={editor.updateSummary} />
          </AccordionContent>
        </AccordionItem>
      </Accordion>

      <div>
        <p className="eyebrow px-1 mb-2">{tSections('reorderHint')}</p>
        <SortableList items={data.sectionOrder} getId={(s) => s} getLabel={(s) => sectionLabels[s]} onReorder={editor.reorderSections}>
          <Accordion type="multiple" value={openSections} onValueChange={onOpenSectionsChange} className="rounded-xl border bg-card overflow-hidden">
            {data.sectionOrder.map((section, index) => (
              <SortableRow
                key={section}
                id={section}
                className={({ isDragging }) => `${index > 0 ? 'border-t border-border' : ''} ${isDragging ? 'relative z-10 bg-card shadow-lg' : ''}`}
              >
                {(drag) => (
                  <AccordionItem value={section} id={`acc-${section}`} className="group relative px-4 border-b-0">
                    <button
                      type="button"
                      aria-label={tSections('dragSection')}
                      className="hover-reveal absolute left-2.5 top-[26px] -translate-y-1/2 z-10 p-[5px] text-muted-foreground/40 cursor-grab touch-none active:scale-90"
                      {...drag.attributes}
                      {...drag.listeners}
                    >
                      <GripVertical className="w-3.5 h-3.5" />
                    </button>
                    <AccordionTrigger className="hover:no-underline hover:bg-muted/40 rounded-md transition-colors duration-200 pr-16 pl-8">
                      <SectionLabel icon={SECTION_ICONS[section]} label={sectionLabels[section]} count={getSectionCount(section)} />
                    </AccordionTrigger>
                    <div className="hover-reveal absolute right-8 top-3.5 flex items-center">
                      <button
                        type="button"
                        aria-label={tSections('moveSectionUp')}
                        disabled={index === 0}
                        className="grid size-6 place-items-center text-muted-foreground hover:text-foreground disabled:opacity-30 transition-colors active:scale-90"
                        onClick={() => editor.reorderSections(moveItem(data.sectionOrder, index, index - 1))}
                      >
                        <ChevronUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label={tSections('moveSectionDown')}
                        disabled={index === data.sectionOrder.length - 1}
                        className="grid size-6 place-items-center text-muted-foreground hover:text-foreground disabled:opacity-30 transition-colors active:scale-90"
                        onClick={() => editor.reorderSections(moveItem(data.sectionOrder, index, index + 1))}
                      >
                        <ChevronDown className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <AccordionContent className="pt-1 pb-6">{renderSectionContent(section)}</AccordionContent>
                  </AccordionItem>
                )}
              </SortableRow>
            ))}
          </Accordion>
        </SortableList>
      </div>
    </div>
  )
}
