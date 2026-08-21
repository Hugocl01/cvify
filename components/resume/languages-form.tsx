'use client'

import { Plus, Trash2, Languages } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { FieldGroup, Field, FieldLabel } from '@/components/ui/field'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import type { Language } from '@/types/resume'

interface LanguagesFormProps {
  languages: Language[]
  onAdd: () => void
  onUpdate: (id: string, field: keyof Language, value: string) => void
  onRemove: (id: string) => void
}

const LEVELS = [
  { value: 'A1', label: 'A1 - Principiante' },
  { value: 'A2', label: 'A2 - Elemental' },
  { value: 'B1', label: 'B1 - Intermedio' },
  { value: 'B2', label: 'B2 - Intermedio alto' },
  { value: 'C1', label: 'C1 - Avanzado' },
  { value: 'C2', label: 'C2 - Maestria' },
  { value: 'Nativo', label: 'Nativo' },
]

export function LanguagesForm({ languages, onAdd, onUpdate, onRemove }: LanguagesFormProps) {
  return (
    <div className="space-y-4">
      {languages.length === 0 ? (
        <div className="text-center py-6 border border-dashed rounded-lg bg-muted/30">
          <Languages className="w-8 h-8 mx-auto text-muted-foreground mb-2" />
          <p className="text-sm text-muted-foreground mb-3">No hay idiomas agregados</p>
          <Button type="button" variant="outline" size="sm" onClick={onAdd}>
            <Plus className="w-4 h-4 mr-1" />
            Agregar idioma
          </Button>
        </div>
      ) : (
        <>
          {languages.map((lang, index) => (
            <div
              key={lang.id}
              className="item-enter p-4 border rounded-lg bg-card space-y-4 relative"
            >
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-muted-foreground">
                  Idioma {index + 1}
                </span>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  className="text-destructive hover:text-destructive hover:bg-destructive/10"
                  onClick={() => onRemove(lang.id)}
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>

              <FieldGroup className="gap-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Field>
                    <FieldLabel>Idioma</FieldLabel>
                    <Input
                      placeholder="Ingles, Frances, Aleman..."
                      value={lang.name}
                      onChange={(e) => onUpdate(lang.id, 'name', e.target.value)}
                    />
                  </Field>

                  <Field>
                    <FieldLabel>Nivel</FieldLabel>
                    <Select
                      value={lang.level}
                      onValueChange={(value) => onUpdate(lang.id, 'level', value)}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Seleccionar nivel" />
                      </SelectTrigger>
                      <SelectContent>
                        {LEVELS.map((level) => (
                          <SelectItem key={level.value} value={level.value}>
                            {level.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </Field>
                </div>
              </FieldGroup>
            </div>
          ))}

          <Button type="button" variant="outline" className="w-full" onClick={onAdd}>
            <Plus className="w-4 h-4 mr-2" />
            Agregar otro idioma
          </Button>
        </>
      )}
    </div>
  )
}
