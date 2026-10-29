'use client'

import { useState } from 'react'
import { useTranslations } from 'next-intl'
import { Plus, FolderGit2, X } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { FieldGroup, Field, FieldLabel } from '@/components/ui/field'
import { Empty, EmptyHeader, EmptyMedia, EmptyTitle, EmptyContent } from '@/components/ui/empty'
import { DraggableItem } from './draggable-item'
import { SortableList, SortableRow } from './sortable-list'
import { moveItem } from '@/lib/utils'
import type { Project } from '@/types/resume'

interface ProjectsFormProps {
  projects: Project[]
  onAdd: () => void
  onUpdate: (id: string, field: keyof Project, value: string | string[]) => void
  onRemove: (id: string) => void
  onDuplicate: (id: string) => void
  onReorder: (projects: Project[]) => void
}

export function ProjectsForm({ projects, onAdd, onUpdate, onRemove, onDuplicate, onReorder }: ProjectsFormProps) {
  const t = useTranslations('forms.projects')
  const [techInputs, setTechInputs] = useState<Record<string, string>>({})

  const handleAddTech = (projectId: string, project: Project) => {
    const tech = techInputs[projectId]?.trim()
    if (tech && !project.technologies.includes(tech)) {
      onUpdate(projectId, 'technologies', [...project.technologies, tech])
      setTechInputs(prev => ({ ...prev, [projectId]: '' }))
    }
  }

  const handleRemoveTech = (projectId: string, project: Project, tech: string) => {
    onUpdate(projectId, 'technologies', project.technologies.filter(t => t !== tech))
  }

  return (
    <div className="space-y-5">
      {projects.length === 0 ? (
        <Empty className="border bg-muted/30 gap-3 md:p-8">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <FolderGit2 />
            </EmptyMedia>
            <EmptyTitle className="text-sm font-normal text-muted-foreground">{t('emptyTitle')}</EmptyTitle>
          </EmptyHeader>
          <EmptyContent>
            <Button type="button" variant="outline" size="sm" onClick={onAdd}>
              <Plus className="w-4 h-4 mr-1" />
              {t('addButton')}
            </Button>
          </EmptyContent>
        </Empty>
      ) : (
        <>
          <SortableList
            items={projects}
            getId={(project) => project.id}
            getLabel={(project) => project.name || t('fallbackLabel')}
            onReorder={onReorder}
          >
            <div className="space-y-5">
              {projects.map((project, index) => (
                <SortableRow key={project.id} id={project.id}>
                  {(drag) => (
                    <DraggableItem
                      dragHandle={drag}
                      label={t('itemLabel', { index: index + 1 })}
                      onRemove={() => onRemove(project.id)}
                      onDuplicate={() => onDuplicate(project.id)}
                      canMoveUp={index > 0}
                      canMoveDown={index < projects.length - 1}
                      onMoveUp={() => onReorder(moveItem(projects, index, index - 1))}
                      onMoveDown={() => onReorder(moveItem(projects, index, index + 1))}
                    >
                      <FieldGroup className="gap-5">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                          <Field>
                            <FieldLabel>{t('nameLabel')}</FieldLabel>
                            <Input
                              placeholder={t('namePlaceholder')}
                              value={project.name}
                              onChange={(e) => onUpdate(project.id, 'name', e.target.value)}
                            />
                          </Field>

                          <Field>
                            <FieldLabel>{t('urlLabel')}</FieldLabel>
                            <Input
                              type="url"
                              placeholder={t('urlPlaceholder')}
                              value={project.url}
                              onChange={(e) => onUpdate(project.id, 'url', e.target.value)}
                            />
                          </Field>
                        </div>

                        <Field>
                          <FieldLabel>{t('descriptionLabel')}</FieldLabel>
                          <Textarea
                            placeholder={t('descriptionPlaceholder')}
                            rows={2}
                            value={project.description}
                            onChange={(e) => onUpdate(project.id, 'description', e.target.value)}
                          />
                        </Field>

                        <Field>
                          <FieldLabel>{t('technologiesLabel')}</FieldLabel>
                          <div className="space-y-3">
                            <div className="flex gap-2">
                              <Input
                                placeholder={t('technologiesPlaceholder')}
                                value={techInputs[project.id] || ''}
                                onChange={(e) => setTechInputs(prev => ({ ...prev, [project.id]: e.target.value }))}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') {
                                    e.preventDefault()
                                    handleAddTech(project.id, project)
                                  }
                                }}
                              />
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => handleAddTech(project.id, project)}
                              >
                                <Plus className="w-4 h-4" />
                              </Button>
                            </div>
                            {project.technologies.length > 0 && (
                              <div className="flex flex-wrap gap-1.5">
                                {project.technologies.map((tech) => (
                                  <Badge key={tech} variant="secondary" className="gap-1 pr-1">
                                    {tech}
                                    <button
                                      type="button"
                                      onClick={() => handleRemoveTech(project.id, project, tech)}
                                      className="ml-1 hover:bg-muted rounded-full p-0.5"
                                    >
                                      <X className="w-3 h-3" />
                                    </button>
                                  </Badge>
                                ))}
                              </div>
                            )}
                          </div>
                        </Field>
                      </FieldGroup>
                    </DraggableItem>
                  )}
                </SortableRow>
              ))}
            </div>
          </SortableList>

          <Button type="button" variant="outline" className="w-full" onClick={onAdd}>
            <Plus className="w-4 h-4 mr-2" />
            {t('addAnother')}
          </Button>
        </>
      )}
    </div>
  )
}
