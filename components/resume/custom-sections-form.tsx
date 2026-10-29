'use client'

import { useTranslations } from 'next-intl'
import { Plus, Trash2, ChevronUp, ChevronDown, ListPlus, GripVertical } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Button } from '@/components/ui/button'
import { FieldGroup, Field, FieldLabel } from '@/components/ui/field'
import { Empty, EmptyHeader, EmptyMedia, EmptyTitle, EmptyContent } from '@/components/ui/empty'
import { Tooltip, TooltipTrigger, TooltipContent } from '@/components/ui/tooltip'
import { SortableList, SortableRow } from './sortable-list'
import { moveItem } from '@/lib/utils'
import { CUSTOM_SECTION_PRESETS } from '@/lib/custom-section-presets'
import type { CustomSection, CustomSectionItem, ContentLanguage } from '@/types/resume'

interface CustomSectionsFormProps {
  sections: CustomSection[]
  contentLanguage: ContentLanguage
  onAddSection: (title?: string) => void
  onUpdateTitle: (id: string, title: string) => void
  onRemoveSection: (id: string) => void
  onReorderSections: (sections: CustomSection[]) => void
  onAddItem: (sectionId: string) => void
  onUpdateItem: (sectionId: string, itemId: string, field: keyof CustomSectionItem, value: string) => void
  onRemoveItem: (sectionId: string, itemId: string) => void
}

function PresetChips({ contentLanguage, onPick }: { contentLanguage: ContentLanguage; onPick: (title: string) => void }) {
  const t = useTranslations('forms.customSections')
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <span className="text-xs text-muted-foreground mr-0.5">{t('presetsLabel')}</span>
      {CUSTOM_SECTION_PRESETS[contentLanguage].map((preset) => (
        <button
          key={preset}
          type="button"
          onClick={() => onPick(preset)}
          className="px-2.5 py-1 rounded-full text-xs border text-muted-foreground hover:text-foreground hover:border-foreground/30 transition-colors active:scale-[0.97]"
        >
          {preset}
        </button>
      ))}
    </div>
  )
}

export function CustomSectionsForm({
  sections,
  contentLanguage,
  onAddSection,
  onUpdateTitle,
  onRemoveSection,
  onReorderSections,
  onAddItem,
  onUpdateItem,
  onRemoveItem,
}: CustomSectionsFormProps) {
  const t = useTranslations('forms.customSections')
  const tDrag = useTranslations('editor.draggableItem')
  return (
    <div className="space-y-4">
      {sections.length === 0 ? (
        <Empty className="border bg-muted/30 gap-3 md:p-8">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <ListPlus />
            </EmptyMedia>
            <EmptyTitle className="text-sm font-normal text-muted-foreground">{t('emptyHint')}</EmptyTitle>
          </EmptyHeader>
          <EmptyContent>
            <Button type="button" variant="outline" size="sm" onClick={() => onAddSection()}>
              <Plus className="w-4 h-4 mr-1" />
              {t('createSection')}
            </Button>
            <PresetChips contentLanguage={contentLanguage} onPick={onAddSection} />
          </EmptyContent>
        </Empty>
      ) : (
        <>
          <SortableList
            items={sections}
            getId={(section) => section.id}
            getLabel={(section) => section.title || t('fallbackLabel')}
            onReorder={onReorderSections}
          >
            <div className="space-y-4">
              {sections.map((section, sIndex) => (
                <SortableRow key={section.id} id={section.id}>
                  {(drag) => (
                    <div
                      className={`item-enter p-4 border rounded-lg bg-card space-y-4 transition-shadow duration-200 ${
                        drag.isDragging ? 'shadow-lg border-ring/40' : ''
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <button
                              type="button"
                              aria-label={tDrag('dragToReorder')}
                              className="touch-none p-1 -ml-1 rounded text-muted-foreground hover:text-foreground cursor-grab active:cursor-grabbing active:scale-90 transition-transform shrink-0"
                              {...drag.attributes}
                              {...drag.listeners}
                            >
                              <GripVertical className="w-4 h-4" />
                            </button>
                          </TooltipTrigger>
                          <TooltipContent>{tDrag('dragToReorder')}</TooltipContent>
                        </Tooltip>
                        <Input
                          placeholder={t('sectionTitlePlaceholder')}
                          value={section.title}
                          onChange={(e) => onUpdateTitle(section.id, e.target.value)}
                          className="font-medium"
                        />
                        <div className="flex items-center shrink-0">
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Button type="button" variant="ghost" size="icon-sm" aria-label={t('moveUp')}
                                disabled={sIndex === 0} onClick={() => onReorderSections(moveItem(sections, sIndex, sIndex - 1))}>
                                <ChevronUp className="w-4 h-4" />
                              </Button>
                            </TooltipTrigger>
                            <TooltipContent>{t('moveUp')}</TooltipContent>
                          </Tooltip>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Button type="button" variant="ghost" size="icon-sm" aria-label={t('moveDown')}
                                disabled={sIndex === sections.length - 1} onClick={() => onReorderSections(moveItem(sections, sIndex, sIndex + 1))}>
                                <ChevronDown className="w-4 h-4" />
                              </Button>
                            </TooltipTrigger>
                            <TooltipContent>{t('moveDown')}</TooltipContent>
                          </Tooltip>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Button type="button" variant="ghost" size="icon-sm" aria-label={t('deleteSection')}
                                className="text-destructive hover:text-destructive hover:bg-destructive/10"
                                onClick={() => onRemoveSection(section.id)}>
                                <Trash2 className="w-4 h-4" />
                              </Button>
                            </TooltipTrigger>
                            <TooltipContent>{t('deleteSection')}</TooltipContent>
                          </Tooltip>
                        </div>
                      </div>

                      {section.items.map((item, index) => (
                        <div key={item.id} className="p-3 border rounded-md bg-muted/20 space-y-3">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-medium text-muted-foreground">{t('itemLabel', { index: index + 1 })}</span>
                            <Button type="button" variant="ghost" size="icon-sm" aria-label={t('deleteItem')}
                              className="text-destructive hover:text-destructive hover:bg-destructive/10"
                              onClick={() => onRemoveItem(section.id, item.id)}>
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                          <FieldGroup className="gap-3">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                              <Field>
                                <FieldLabel>{t('titleLabel')}</FieldLabel>
                                <Input placeholder={t('titlePlaceholder')}
                                  value={item.title}
                                  onChange={(e) => onUpdateItem(section.id, item.id, 'title', e.target.value)} />
                              </Field>
                              <Field>
                                <FieldLabel>{t('subtitleLabel')}</FieldLabel>
                                <Input placeholder={t('subtitlePlaceholder')}
                                  value={item.subtitle}
                                  onChange={(e) => onUpdateItem(section.id, item.id, 'subtitle', e.target.value)} />
                              </Field>
                            </div>
                            <Field>
                              <FieldLabel>{t('dateLabel')}</FieldLabel>
                              <Input type="month"
                                value={item.date}
                                onChange={(e) => onUpdateItem(section.id, item.id, 'date', e.target.value)} />
                            </Field>
                            <Field>
                              <FieldLabel>{t('descriptionLabel')}</FieldLabel>
                              <Textarea rows={2} placeholder={t('descriptionPlaceholder')}
                                value={item.description}
                                onChange={(e) => onUpdateItem(section.id, item.id, 'description', e.target.value)} />
                            </Field>
                          </FieldGroup>
                        </div>
                      ))}

                      <Button type="button" variant="outline" size="sm" className="w-full"
                        onClick={() => onAddItem(section.id)}>
                        <Plus className="w-4 h-4 mr-1" />
                        {t('addItem')}
                      </Button>
                    </div>
                  )}
                </SortableRow>
              ))}
            </div>
          </SortableList>

          <Button type="button" variant="outline" className="w-full" onClick={() => onAddSection()}>
            <Plus className="w-4 h-4 mr-2" />
            {t('createAnother')}
          </Button>
          <PresetChips contentLanguage={contentLanguage} onPick={onAddSection} />
        </>
      )}
    </div>
  )
}
