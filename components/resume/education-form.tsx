'use client'

import { useTranslations } from 'next-intl'
import { Plus, GraduationCap } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Button } from '@/components/ui/button'
import { FieldGroup, Field, FieldLabel, FieldError } from '@/components/ui/field'
import { Empty, EmptyHeader, EmptyMedia, EmptyTitle, EmptyContent } from '@/components/ui/empty'
import { DraggableItem } from './draggable-item'
import { SortableList, SortableRow } from './sortable-list'
import { moveItem } from '@/lib/utils'
import { dateRangeError } from '@/lib/validation'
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
  const t = useTranslations('forms.education')
  const tValidation = useTranslations('forms.validation')
  return (
    <div className="space-y-4">
      {education.length === 0 ? (
        <Empty className="border bg-muted/30 gap-3 md:p-8">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <GraduationCap />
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
            items={education}
            getId={(edu) => edu.id}
            getLabel={(edu) => edu.degree || edu.institution || t('fallbackLabel')}
            onReorder={onReorder}
          >
            <div className="space-y-4">
              {education.map((edu, index) => {
                const endDateErr = dateRangeError(edu.startDate, edu.endDate)
                return (
                <SortableRow key={edu.id} id={edu.id}>
                  {(drag) => (
                    <DraggableItem
                      dragHandle={drag}
                      label={t('itemLabel', { index: index + 1 })}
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
                            <FieldLabel>{t('institutionLabel')}</FieldLabel>
                            <Input
                              placeholder={t('institutionPlaceholder')}
                              value={edu.institution}
                              onChange={(e) => onUpdate(edu.id, 'institution', e.target.value)}
                            />
                          </Field>

                          <Field>
                            <FieldLabel>{t('degreeLabel')}</FieldLabel>
                            <Input
                              placeholder={t('degreePlaceholder')}
                              value={edu.degree}
                              onChange={(e) => onUpdate(edu.id, 'degree', e.target.value)}
                            />
                          </Field>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <Field>
                            <FieldLabel>{t('startDateLabel')}</FieldLabel>
                            <Input
                              type="month"
                              value={edu.startDate}
                              onChange={(e) => onUpdate(edu.id, 'startDate', e.target.value)}
                            />
                          </Field>

                          <Field>
                            <FieldLabel>{t('endDateLabel')}</FieldLabel>
                            <Input
                              type="month"
                              value={edu.endDate}
                              aria-invalid={endDateErr != null}
                              onChange={(e) => onUpdate(edu.id, 'endDate', e.target.value)}
                            />
                            <FieldError>{endDateErr && tValidation(endDateErr)}</FieldError>
                          </Field>
                        </div>

                        <Field>
                          <FieldLabel>{t('descriptionLabel')}</FieldLabel>
                          <Textarea
                            placeholder={t('descriptionPlaceholder')}
                            rows={2}
                            value={edu.description}
                            onChange={(e) => onUpdate(edu.id, 'description', e.target.value)}
                          />
                        </Field>
                      </FieldGroup>
                    </DraggableItem>
                  )}
                </SortableRow>
                )
              })}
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
