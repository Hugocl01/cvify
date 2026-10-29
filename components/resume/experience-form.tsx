'use client'

import { useTranslations } from 'next-intl'
import { Plus, Building2 } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Button } from '@/components/ui/button'
import { FieldGroup, Field, FieldLabel, FieldDescription, FieldError } from '@/components/ui/field'
import { Empty, EmptyHeader, EmptyMedia, EmptyTitle, EmptyContent } from '@/components/ui/empty'
import { DraggableItem } from './draggable-item'
import { SortableList, SortableRow } from './sortable-list'
import { moveItem } from '@/lib/utils'
import { dateRangeError } from '@/lib/validation'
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
  const t = useTranslations('forms.experience')
  const tValidation = useTranslations('forms.validation')
  return (
    <div className="space-y-4">
      {experiences.length === 0 ? (
        <Empty className="border bg-muted/30 gap-3 md:p-8">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <Building2 />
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
            items={experiences}
            getId={(exp) => exp.id}
            getLabel={(exp) => exp.position || exp.company || t('fallbackLabel')}
            onReorder={onReorder}
          >
            <div className="space-y-4">
              {experiences.map((exp, index) => {
                const endDateErr = dateRangeError(exp.startDate, exp.endDate)
                return (
                <SortableRow key={exp.id} id={exp.id}>
                  {(drag) => (
                    <DraggableItem
                      dragHandle={drag}
                      label={t('itemLabel', { index: index + 1 })}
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
                            <FieldLabel>{t('companyLabel')}</FieldLabel>
                            <Input
                              placeholder={t('companyPlaceholder')}
                              value={exp.company}
                              onChange={(e) => onUpdate(exp.id, 'company', e.target.value)}
                            />
                          </Field>

                          <Field>
                            <FieldLabel>{t('positionLabel')}</FieldLabel>
                            <Input
                              placeholder={t('positionPlaceholder')}
                              value={exp.position}
                              onChange={(e) => onUpdate(exp.id, 'position', e.target.value)}
                            />
                          </Field>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <Field>
                            <FieldLabel>{t('startDateLabel')}</FieldLabel>
                            <Input
                              type="month"
                              value={exp.startDate}
                              onChange={(e) => onUpdate(exp.id, 'startDate', e.target.value)}
                            />
                          </Field>

                          <Field>
                            <FieldLabel>{t('endDateLabel')}</FieldLabel>
                            <Input
                              type="month"
                              placeholder={t('endDatePlaceholder')}
                              value={exp.endDate}
                              aria-invalid={endDateErr != null}
                              onChange={(e) => onUpdate(exp.id, 'endDate', e.target.value)}
                            />
                            <FieldError>{endDateErr && tValidation(endDateErr)}</FieldError>
                          </Field>
                        </div>

                        <Field>
                          <FieldLabel>{t('descriptionLabel')}</FieldLabel>
                          <Textarea
                            placeholder={t('descriptionPlaceholder')}
                            rows={4}
                            value={exp.description}
                            onChange={(e) => onUpdate(exp.id, 'description', e.target.value)}
                          />
                          <FieldDescription>{t('descriptionHint')}</FieldDescription>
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
