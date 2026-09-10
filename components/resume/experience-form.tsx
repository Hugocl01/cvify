'use client'

import { useState } from 'react'
import { Plus, Building2 } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Button } from '@/components/ui/button'
import { FieldGroup, Field, FieldLabel, FieldDescription } from '@/components/ui/field'
import { DraggableItem } from './draggable-item'
import { moveItem } from '@/lib/utils'
import type { Experience } from '@/types/resume'

interface ExperienceFormProps {
  experiences: Experience[]
  onAdd: () => void
  onUpdate: (id: string, field: keyof Experience, value: string) => void
  onRemove: (id: string) => void
  onDuplicate: (id: string) => void
  onReorder: (experiences: Experience[]) => void
}

export function ExperienceForm({ experiences, onAdd, onUpdate, onRemove, onDuplicate, onReorder }: ExperienceFormProps) {
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null)

  const handleDragStart = (index: number) => {
    setDraggedIndex(index)
  }

  const handleDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault()
    if (draggedIndex === null || draggedIndex === index) return
    
    const newExperiences = [...experiences]
    const draggedItem = newExperiences[draggedIndex]
    newExperiences.splice(draggedIndex, 1)
    newExperiences.splice(index, 0, draggedItem)
    onReorder(newExperiences)
    setDraggedIndex(index)
  }

  const handleDragEnd = () => {
    setDraggedIndex(null)
  }

  return (
    <div className="space-y-4">
      {experiences.length === 0 ? (
        <div className="text-center py-6 border border-dashed rounded-lg bg-muted/30">
          <Building2 className="w-8 h-8 mx-auto text-muted-foreground mb-2" />
          <p className="text-sm text-muted-foreground mb-3">No hay experiencia agregada</p>
          <Button type="button" variant="outline" size="sm" onClick={onAdd}>
            <Plus className="w-4 h-4 mr-1" />
            Agregar experiencia
          </Button>
        </div>
      ) : (
        <>
          {experiences.map((exp, index) => (
            <DraggableItem
              key={exp.id}
              id={exp.id}
              index={index}
              label={`Experiencia ${index + 1}`}
              isDragging={draggedIndex === index}
              onDragStart={(_, i) => handleDragStart(i)}
              onDragOver={handleDragOver}
              onDragEnd={handleDragEnd}
              onRemove={() => onRemove(exp.id)}
              onDuplicate={() => onDuplicate(exp.id)}
              canMoveUp={index > 0}
              canMoveDown={index < experiences.length - 1}
              onMoveUp={() => onReorder(moveItem(experiences, index, index - 1))}
              onMoveDown={() => onReorder(moveItem(experiences, index, index + 1))}
            >
              <FieldGroup className="gap-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Field>
                    <FieldLabel>Empresa</FieldLabel>
                    <Input
                      placeholder="Nombre de la empresa"
                      value={exp.company}
                      onChange={(e) => onUpdate(exp.id, 'company', e.target.value)}
                    />
                  </Field>

                  <Field>
                    <FieldLabel>Cargo</FieldLabel>
                    <Input
                      placeholder="Tu puesto"
                      value={exp.position}
                      onChange={(e) => onUpdate(exp.id, 'position', e.target.value)}
                    />
                  </Field>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Field>
                    <FieldLabel>Fecha de inicio</FieldLabel>
                    <Input
                      type="month"
                      value={exp.startDate}
                      onChange={(e) => onUpdate(exp.id, 'startDate', e.target.value)}
                    />
                  </Field>

                  <Field>
                    <FieldLabel>Fecha de fin</FieldLabel>
                    <Input
                      type="month"
                      placeholder="Actual"
                      value={exp.endDate}
                      onChange={(e) => onUpdate(exp.id, 'endDate', e.target.value)}
                    />
                  </Field>
                </div>

                <Field>
                  <FieldLabel>Descripción</FieldLabel>
                  <Textarea
                    placeholder={'Describe tus responsabilidades y logros...\nUsá un renglón por logro para que se vean como lista en el CV.'}
                    rows={4}
                    value={exp.description}
                    onChange={(e) => onUpdate(exp.id, 'description', e.target.value)}
                  />
                  <FieldDescription>Los saltos de línea se respetan en la vista previa.</FieldDescription>
                </Field>
              </FieldGroup>
            </DraggableItem>
          ))}

          <Button type="button" variant="outline" className="w-full" onClick={onAdd}>
            <Plus className="w-4 h-4 mr-2" />
            Agregar otra experiencia
          </Button>
        </>
      )}
    </div>
  )
}
