'use client'

import { useState } from 'react'
import { Plus, GraduationCap } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Button } from '@/components/ui/button'
import { FieldGroup, Field, FieldLabel } from '@/components/ui/field'
import { DraggableItem } from './draggable-item'
import { moveItem } from '@/lib/utils'
import type { Education } from '@/types/resume'

interface EducationFormProps {
  education: Education[]
  onAdd: () => void
  onUpdate: (id: string, field: keyof Education, value: string) => void
  onRemove: (id: string) => void
  onDuplicate: (id: string) => void
  onReorder: (education: Education[]) => void
}

export function EducationForm({ education, onAdd, onUpdate, onRemove, onDuplicate, onReorder }: EducationFormProps) {
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null)

  const handleDragStart = (index: number) => {
    setDraggedIndex(index)
  }

  const handleDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault()
    if (draggedIndex === null || draggedIndex === index) return
    
    const newEducation = [...education]
    const draggedItem = newEducation[draggedIndex]
    newEducation.splice(draggedIndex, 1)
    newEducation.splice(index, 0, draggedItem)
    onReorder(newEducation)
    setDraggedIndex(index)
  }

  const handleDragEnd = () => {
    setDraggedIndex(null)
  }

  return (
    <div className="space-y-4">
      {education.length === 0 ? (
        <div className="text-center py-6 border border-dashed rounded-lg bg-muted/30">
          <GraduationCap className="w-8 h-8 mx-auto text-muted-foreground mb-2" />
          <p className="text-sm text-muted-foreground mb-3">No hay educación agregada</p>
          <Button type="button" variant="outline" size="sm" onClick={onAdd}>
            <Plus className="w-4 h-4 mr-1" />
            Agregar educación
          </Button>
        </div>
      ) : (
        <>
          {education.map((edu, index) => (
            <DraggableItem
              key={edu.id}
              id={edu.id}
              index={index}
              label={`Educación ${index + 1}`}
              isDragging={draggedIndex === index}
              onDragStart={(_, i) => handleDragStart(i)}
              onDragOver={handleDragOver}
              onDragEnd={handleDragEnd}
              onRemove={() => onRemove(edu.id)}
              onDuplicate={() => onDuplicate(edu.id)}
              canMoveUp={index > 0}
              canMoveDown={index < education.length - 1}
              onMoveUp={() => onReorder(moveItem(education, index, index - 1))}
              onMoveDown={() => onReorder(moveItem(education, index, index + 1))}
            >
              <FieldGroup className="gap-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Field>
                    <FieldLabel>Institución</FieldLabel>
                    <Input
                      placeholder="Universidad o centro educativo"
                      value={edu.institution}
                      onChange={(e) => onUpdate(edu.id, 'institution', e.target.value)}
                    />
                  </Field>

                  <Field>
                    <FieldLabel>Título / Grado</FieldLabel>
                    <Input
                      placeholder="Ingeniería en Sistemas"
                      value={edu.degree}
                      onChange={(e) => onUpdate(edu.id, 'degree', e.target.value)}
                    />
                  </Field>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Field>
                    <FieldLabel>Fecha de inicio</FieldLabel>
                    <Input
                      type="month"
                      value={edu.startDate}
                      onChange={(e) => onUpdate(edu.id, 'startDate', e.target.value)}
                    />
                  </Field>

                  <Field>
                    <FieldLabel>Fecha de fin</FieldLabel>
                    <Input
                      type="month"
                      value={edu.endDate}
                      onChange={(e) => onUpdate(edu.id, 'endDate', e.target.value)}
                    />
                  </Field>
                </div>

                <Field>
                  <FieldLabel>Descripción (opcional)</FieldLabel>
                  <Textarea
                    placeholder="Logros académicos, cursos relevantes..."
                    rows={2}
                    value={edu.description}
                    onChange={(e) => onUpdate(edu.id, 'description', e.target.value)}
                  />
                </Field>
              </FieldGroup>
            </DraggableItem>
          ))}

          <Button type="button" variant="outline" className="w-full" onClick={onAdd}>
            <Plus className="w-4 h-4 mr-2" />
            Agregar otra educación
          </Button>
        </>
      )}
    </div>
  )
}
