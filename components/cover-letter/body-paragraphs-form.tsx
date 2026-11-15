'use client'

import { useTranslations } from 'next-intl'
import { Plus } from 'lucide-react'
import { Textarea } from '@/components/ui/textarea'
import { Button } from '@/components/ui/button'
import { DraggableItem } from '@/components/resume/draggable-item'
import { SortableList, SortableRow } from '@/components/resume/sortable-list'
import { moveItem } from '@/lib/utils'
import type { CoverLetterParagraph } from '@/types/cover-letter'

interface BodyParagraphsFormProps {
  paragraphs: CoverLetterParagraph[]
  onAdd: () => void
  onUpdate: (id: string, text: string) => void
  onRemove: (id: string) => void
  onReorder: (paragraphs: CoverLetterParagraph[]) => void
}

export function BodyParagraphsForm({ paragraphs, onAdd, onUpdate, onRemove, onReorder }: BodyParagraphsFormProps) {
  const t = useTranslations('coverLetter.body')

  return (
    <div className="space-y-5">
      <SortableList
        items={paragraphs}
        getId={(p) => p.id}
        getLabel={(p) => t('paragraphLabel', { index: paragraphs.findIndex((x) => x.id === p.id) + 1 })}
        onReorder={onReorder}
      >
        <div className="space-y-5">
          {paragraphs.map((paragraph, index) => (
            <SortableRow key={paragraph.id} id={paragraph.id}>
              {(drag) => (
                <DraggableItem
                  dragHandle={drag}
                  label={t('paragraphLabel', { index: index + 1 })}
                  onRemove={paragraphs.length > 1 ? () => onRemove(paragraph.id) : undefined}
                  canMoveUp={index > 0}
                  canMoveDown={index < paragraphs.length - 1}
                  onMoveUp={() => onReorder(moveItem(paragraphs, index, index - 1))}
                  onMoveDown={() => onReorder(moveItem(paragraphs, index, index + 1))}
                >
                  <Textarea
                    aria-label={t('paragraphLabel', { index: index + 1 })}
                    placeholder={t('placeholder')}
                    rows={4}
                    value={paragraph.text}
                    onChange={(e) => onUpdate(paragraph.id, e.target.value)}
                  />
                </DraggableItem>
              )}
            </SortableRow>
          ))}
        </div>
      </SortableList>

      <Button type="button" variant="outline" className="w-full" onClick={onAdd}>
        <Plus className="w-4 h-4" />
        {t('addButton')}
      </Button>
    </div>
  )
}
