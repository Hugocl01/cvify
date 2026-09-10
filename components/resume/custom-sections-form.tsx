'use client'

import { Plus, Trash2, ChevronUp, ChevronDown, ListPlus } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Button } from '@/components/ui/button'
import { FieldGroup, Field, FieldLabel } from '@/components/ui/field'
import type { CustomSection, CustomSectionItem } from '@/types/resume'

interface CustomSectionsFormProps {
  sections: CustomSection[]
  onAddSection: () => void
  onUpdateTitle: (id: string, title: string) => void
  onRemoveSection: (id: string) => void
  onMoveSection: (id: string, dir: -1 | 1) => void
  onAddItem: (sectionId: string) => void
  onUpdateItem: (sectionId: string, itemId: string, field: keyof CustomSectionItem, value: string) => void
  onRemoveItem: (sectionId: string, itemId: string) => void
}

export function CustomSectionsForm({
  sections,
  onAddSection,
  onUpdateTitle,
  onRemoveSection,
  onMoveSection,
  onAddItem,
  onUpdateItem,
  onRemoveItem,
}: CustomSectionsFormProps) {
  return (
    <div className="space-y-4">
      {sections.length === 0 ? (
        <div className="text-center py-6 border border-dashed rounded-lg bg-muted/30">
          <ListPlus className="w-8 h-8 mx-auto text-muted-foreground mb-2" />
          <p className="text-sm text-muted-foreground mb-3">
            Voluntariado, premios, publicaciones, referencias, cursos…
          </p>
          <Button type="button" variant="outline" size="sm" onClick={onAddSection}>
            <Plus className="w-4 h-4 mr-1" />
            Crear sección
          </Button>
        </div>
      ) : (
        <>
          {sections.map((section, sIndex) => (
            <div key={section.id} className="item-enter p-4 border rounded-lg bg-card space-y-4">
              <div className="flex items-center gap-2">
                <Input
                  placeholder="Título de la sección (p. ej. Voluntariado)"
                  value={section.title}
                  onChange={(e) => onUpdateTitle(section.id, e.target.value)}
                  className="font-medium"
                />
                <div className="flex items-center shrink-0">
                  <Button type="button" variant="ghost" size="icon-sm" aria-label="Subir sección"
                    disabled={sIndex === 0} onClick={() => onMoveSection(section.id, -1)}>
                    <ChevronUp className="w-4 h-4" />
                  </Button>
                  <Button type="button" variant="ghost" size="icon-sm" aria-label="Bajar sección"
                    disabled={sIndex === sections.length - 1} onClick={() => onMoveSection(section.id, 1)}>
                    <ChevronDown className="w-4 h-4" />
                  </Button>
                  <Button type="button" variant="ghost" size="icon-sm" aria-label="Eliminar sección"
                    className="text-destructive hover:text-destructive hover:bg-destructive/10"
                    onClick={() => onRemoveSection(section.id)}>
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>

              {section.items.map((item, index) => (
                <div key={item.id} className="p-3 border rounded-md bg-muted/20 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-muted-foreground">Ítem {index + 1}</span>
                    <Button type="button" variant="ghost" size="icon-sm" aria-label="Eliminar ítem"
                      className="text-destructive hover:text-destructive hover:bg-destructive/10"
                      onClick={() => onRemoveItem(section.id, item.id)}>
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                  <FieldGroup className="gap-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <Field>
                        <FieldLabel>Título</FieldLabel>
                        <Input placeholder="Nombre / cargo / premio"
                          value={item.title}
                          onChange={(e) => onUpdateItem(section.id, item.id, 'title', e.target.value)} />
                      </Field>
                      <Field>
                        <FieldLabel>Subtítulo (opcional)</FieldLabel>
                        <Input placeholder="Organización, emisor…"
                          value={item.subtitle}
                          onChange={(e) => onUpdateItem(section.id, item.id, 'subtitle', e.target.value)} />
                      </Field>
                    </div>
                    <Field>
                      <FieldLabel>Fecha (opcional)</FieldLabel>
                      <Input type="month"
                        value={item.date}
                        onChange={(e) => onUpdateItem(section.id, item.id, 'date', e.target.value)} />
                    </Field>
                    <Field>
                      <FieldLabel>Descripción (opcional)</FieldLabel>
                      <Textarea rows={2} placeholder="Detalle…"
                        value={item.description}
                        onChange={(e) => onUpdateItem(section.id, item.id, 'description', e.target.value)} />
                    </Field>
                  </FieldGroup>
                </div>
              ))}

              <Button type="button" variant="outline" size="sm" className="w-full"
                onClick={() => onAddItem(section.id)}>
                <Plus className="w-4 h-4 mr-1" />
                Añadir elemento
              </Button>
            </div>
          ))}

          <Button type="button" variant="outline" className="w-full" onClick={onAddSection}>
            <Plus className="w-4 h-4 mr-2" />
            Crear otra sección
          </Button>
        </>
      )}
    </div>
  )
}
