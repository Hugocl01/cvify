'use client'

import { useState } from 'react'
import { Plus, Trash2, FolderGit2, X, Copy } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { FieldGroup, Field, FieldLabel } from '@/components/ui/field'
import type { Project } from '@/types/resume'

interface ProjectsFormProps {
  projects: Project[]
  onAdd: () => void
  onUpdate: (id: string, field: keyof Project, value: string | string[]) => void
  onRemove: (id: string) => void
  onDuplicate: (id: string) => void
}

export function ProjectsForm({ projects, onAdd, onUpdate, onRemove, onDuplicate }: ProjectsFormProps) {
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
    <div className="space-y-4">
      {projects.length === 0 ? (
        <div className="text-center py-6 border border-dashed rounded-lg bg-muted/30">
          <FolderGit2 className="w-8 h-8 mx-auto text-muted-foreground mb-2" />
          <p className="text-sm text-muted-foreground mb-3">No hay proyectos agregados</p>
          <Button type="button" variant="outline" size="sm" onClick={onAdd}>
            <Plus className="w-4 h-4 mr-1" />
            Agregar proyecto
          </Button>
        </div>
      ) : (
        <>
          {projects.map((project, index) => (
            <div
              key={project.id}
              className="item-enter p-4 border rounded-lg bg-card space-y-4 relative"
            >
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-muted-foreground">
                  Proyecto {index + 1}
                </span>
                <div className="flex items-center">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    aria-label="Duplicar"
                    onClick={() => onDuplicate(project.id)}
                  >
                    <Copy className="w-4 h-4" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    aria-label="Eliminar"
                    className="text-destructive hover:text-destructive hover:bg-destructive/10"
                    onClick={() => onRemove(project.id)}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>

              <FieldGroup className="gap-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Field>
                    <FieldLabel>Nombre del proyecto</FieldLabel>
                    <Input
                      placeholder="Mi App Genial"
                      value={project.name}
                      onChange={(e) => onUpdate(project.id, 'name', e.target.value)}
                    />
                  </Field>

                  <Field>
                    <FieldLabel>URL (opcional)</FieldLabel>
                    <Input
                      type="url"
                      placeholder="https://github.com/..."
                      value={project.url}
                      onChange={(e) => onUpdate(project.id, 'url', e.target.value)}
                    />
                  </Field>
                </div>

                <Field>
                  <FieldLabel>Descripción</FieldLabel>
                  <Textarea
                    placeholder="Describe el proyecto y tu rol..."
                    rows={2}
                    value={project.description}
                    onChange={(e) => onUpdate(project.id, 'description', e.target.value)}
                  />
                </Field>

                <Field>
                  <FieldLabel>Tecnologías</FieldLabel>
                  <div className="space-y-2">
                    <div className="flex gap-2">
                      <Input
                        placeholder="React, Node.js, Python..."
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
            </div>
          ))}

          <Button type="button" variant="outline" className="w-full" onClick={onAdd}>
            <Plus className="w-4 h-4 mr-2" />
            Agregar otro proyecto
          </Button>
        </>
      )}
    </div>
  )
}
