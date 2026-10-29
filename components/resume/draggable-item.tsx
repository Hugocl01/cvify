'use client'

import { useTranslations } from 'next-intl'
import { GripVertical, Trash2, ChevronUp, ChevronDown, Copy } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Tooltip, TooltipTrigger, TooltipContent } from '@/components/ui/tooltip'
import type { useSortable } from '@dnd-kit/sortable'

interface DraggableItemProps {
  children: React.ReactNode
  /** Attributes/listeners from the enclosing `SortableRow`, spread onto the grip handle. */
  dragHandle: {
    attributes: ReturnType<typeof useSortable>['attributes']
    listeners: ReturnType<typeof useSortable>['listeners']
    isDragging: boolean
  }
  onRemove?: () => void
  onDuplicate?: () => void
  onMoveUp?: () => void
  onMoveDown?: () => void
  canMoveUp?: boolean
  canMoveDown?: boolean
  label?: string
}

export function DraggableItem({
  children,
  dragHandle,
  onRemove,
  onDuplicate,
  onMoveUp,
  onMoveDown,
  canMoveUp = true,
  canMoveDown = true,
  label,
}: DraggableItemProps) {
  const t = useTranslations('editor.draggableItem')
  return (
    <div
      className={`item-enter p-4 border rounded-lg bg-card space-y-4 relative transition-shadow duration-200 ${
        dragHandle.isDragging ? 'shadow-lg border-ring/40' : 'hover:border-ring/30'
      }`}
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1">
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                aria-label={t('dragToReorder')}
                className="touch-none p-1 -ml-1 rounded text-muted-foreground hover:text-foreground cursor-grab active:cursor-grabbing active:scale-90 transition-transform"
                {...dragHandle.attributes}
                {...dragHandle.listeners}
              >
                <GripVertical className="w-4 h-4" />
              </button>
            </TooltipTrigger>
            <TooltipContent>{t('dragToReorder')}</TooltipContent>
          </Tooltip>
          {label && (
            <span className="text-sm font-medium text-muted-foreground mr-1">
              {label}
            </span>
          )}
          {(onMoveUp || onMoveDown) && (
            <div className="flex items-center">
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    aria-label={t('moveUp')}
                    disabled={!canMoveUp}
                    onClick={onMoveUp}
                  >
                    <ChevronUp className="w-4 h-4" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>{t('moveUp')}</TooltipContent>
              </Tooltip>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    aria-label={t('moveDown')}
                    disabled={!canMoveDown}
                    onClick={onMoveDown}
                  >
                    <ChevronDown className="w-4 h-4" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>{t('moveDown')}</TooltipContent>
              </Tooltip>
            </div>
          )}
        </div>
        <div className="flex items-center">
          {onDuplicate && (
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label={t('duplicate')}
                  onClick={onDuplicate}
                >
                  <Copy className="w-4 h-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>{t('duplicate')}</TooltipContent>
            </Tooltip>
          )}
          {onRemove && (
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label={t('remove')}
                  className="text-destructive hover:text-destructive hover:bg-destructive/10"
                  onClick={onRemove}
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>{t('remove')}</TooltipContent>
            </Tooltip>
          )}
        </div>
      </div>
      {children}
    </div>
  )
}
