'use client'

import { useTranslations } from 'next-intl'
import { Plus, Languages } from 'lucide-react'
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
import { Empty, EmptyHeader, EmptyMedia, EmptyTitle, EmptyContent } from '@/components/ui/empty'
import { DraggableItem } from './draggable-item'
import { SortableList, SortableRow } from './sortable-list'
import { moveItem } from '@/lib/utils'
import type { Language } from '@/types/resume'

interface LanguagesFormProps {
  languages: Language[]
  onAdd: () => void
  onUpdate: (id: string, field: keyof Language, value: string) => void
  onRemove: (id: string) => void
  onReorder: (languages: Language[]) => void
}

const LEVEL_VALUES: Language['level'][] = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2', 'Nativo']

export function LanguagesForm({ languages, onAdd, onUpdate, onRemove, onReorder }: LanguagesFormProps) {
  const t = useTranslations('forms.languages')
  return (
    <div className="space-y-5">
      {languages.length === 0 ? (
        <Empty className="border bg-muted/30 gap-3 md:p-8">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <Languages />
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
            items={languages}
            getId={(lang) => lang.id}
            getLabel={(lang) => lang.name || t('fallbackLabel')}
            onReorder={onReorder}
          >
            <div className="space-y-5">
              {languages.map((lang, index) => (
                <SortableRow key={lang.id} id={lang.id}>
                  {(drag) => (
                    <DraggableItem
                      dragHandle={drag}
                      label={t('itemLabel', { index: index + 1 })}
                      onRemove={() => onRemove(lang.id)}
                      canMoveUp={index > 0}
                      canMoveDown={index < languages.length - 1}
                      onMoveUp={() => onReorder(moveItem(languages, index, index - 1))}
                      onMoveDown={() => onReorder(moveItem(languages, index, index + 1))}
                    >
                      <FieldGroup className="gap-5">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                          <Field>
                            <FieldLabel>{t('nameLabel')}</FieldLabel>
                            <Input
                              placeholder={t('namePlaceholder')}
                              value={lang.name}
                              onChange={(e) => onUpdate(lang.id, 'name', e.target.value)}
                            />
                          </Field>

                          <Field>
                            <FieldLabel>{t('levelLabel')}</FieldLabel>
                            <Select
                              value={lang.level}
                              onValueChange={(value) => onUpdate(lang.id, 'level', value)}
                            >
                              <SelectTrigger>
                                <SelectValue placeholder={t('levelPlaceholder')} />
                              </SelectTrigger>
                              <SelectContent>
                                {LEVEL_VALUES.map((level) => (
                                  <SelectItem key={level} value={level}>
                                    {t(`levels.${level}`)}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </Field>
                        </div>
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
