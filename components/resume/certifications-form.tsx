'use client'

import { useTranslations } from 'next-intl'
import { Plus, Award } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { FieldGroup, Field, FieldLabel } from '@/components/ui/field'
import { Empty, EmptyHeader, EmptyMedia, EmptyTitle, EmptyContent } from '@/components/ui/empty'
import { DraggableItem } from './draggable-item'
import { SortableList, SortableRow } from './sortable-list'
import { moveItem } from '@/lib/utils'
import type { Certification } from '@/types/resume'

interface CertificationsFormProps {
  certifications: Certification[]
  onAdd: () => void
  onUpdate: (id: string, field: keyof Certification, value: string) => void
  onRemove: (id: string) => void
  onReorder: (certifications: Certification[]) => void
}

export function CertificationsForm({ certifications, onAdd, onUpdate, onRemove, onReorder }: CertificationsFormProps) {
  const t = useTranslations('forms.certifications')
  return (
    <div className="space-y-4">
      {certifications.length === 0 ? (
        <Empty className="border bg-muted/30 gap-3 md:p-8">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <Award />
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
            items={certifications}
            getId={(cert) => cert.id}
            getLabel={(cert) => cert.name || t('fallbackLabel')}
            onReorder={onReorder}
          >
            <div className="space-y-4">
              {certifications.map((cert, index) => (
                <SortableRow key={cert.id} id={cert.id}>
                  {(drag) => (
                    <DraggableItem
                      dragHandle={drag}
                      label={t('itemLabel', { index: index + 1 })}
                      onRemove={() => onRemove(cert.id)}
                      canMoveUp={index > 0}
                      canMoveDown={index < certifications.length - 1}
                      onMoveUp={() => onReorder(moveItem(certifications, index, index - 1))}
                      onMoveDown={() => onReorder(moveItem(certifications, index, index + 1))}
                    >
                      <FieldGroup className="gap-4">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <Field>
                            <FieldLabel>{t('nameLabel')}</FieldLabel>
                            <Input
                              placeholder={t('namePlaceholder')}
                              value={cert.name}
                              onChange={(e) => onUpdate(cert.id, 'name', e.target.value)}
                            />
                          </Field>

                          <Field>
                            <FieldLabel>{t('issuerLabel')}</FieldLabel>
                            <Input
                              placeholder={t('issuerPlaceholder')}
                              value={cert.issuer}
                              onChange={(e) => onUpdate(cert.id, 'issuer', e.target.value)}
                            />
                          </Field>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <Field>
                            <FieldLabel>{t('dateLabel')}</FieldLabel>
                            <Input
                              type="month"
                              value={cert.date}
                              onChange={(e) => onUpdate(cert.id, 'date', e.target.value)}
                            />
                          </Field>

                          <Field>
                            <FieldLabel>{t('urlLabel')}</FieldLabel>
                            <Input
                              type="url"
                              placeholder={t('urlPlaceholder')}
                              value={cert.url}
                              onChange={(e) => onUpdate(cert.id, 'url', e.target.value)}
                            />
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
