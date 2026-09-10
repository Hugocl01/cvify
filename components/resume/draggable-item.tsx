'use client'

import { GripVertical, Trash2, ChevronUp, ChevronDown, Copy } from 'lucide-react'
import { Button } from '@/components/ui/button'

interface DraggableItemProps {
  id: string
  index: number
  children: React.ReactNode
  onDragStart: (e: React.DragEvent, index: number) => void
  onDragOver: (e: React.DragEvent, index: number) => void
  onDragEnd: () => void
  onRemove?: () => void
  onDuplicate?: () => void
  onMoveUp?: () => void
  onMoveDown?: () => void
  canMoveUp?: boolean
  canMoveDown?: boolean
  label?: string
  isDragging?: boolean
}

export function DraggableItem({
  index,
  children,
  onDragStart,
  onDragOver,
  onDragEnd,
  onRemove,
  onDuplicate,
  onMoveUp,
  onMoveDown,
  canMoveUp = true,
  canMoveDown = true,
  label,
  isDragging = false,
}: DraggableItemProps) {
  return (
    <div
      draggable
      onDragStart={(e) => onDragStart(e, index)}
      onDragOver={(e) => {
        e.preventDefault()
        onDragOver(e, index)
      }}
      onDragEnd={onDragEnd}
      className={`item-enter p-4 border rounded-lg bg-card space-y-4 relative cursor-move transition-all duration-200 ${
        isDragging ? 'opacity-50 border-primary' : 'hover:border-primary/50'
      }`}
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1">
          <GripVertical className="w-4 h-4 text-muted-foreground shrink-0" />
          {label && (
            <span className="text-sm font-medium text-muted-foreground mr-1">
              {label}
            </span>
          )}
          {(onMoveUp || onMoveDown) && (
            <div className="flex items-center">
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label="Mover arriba"
                disabled={!canMoveUp}
                onClick={onMoveUp}
              >
                <ChevronUp className="w-4 h-4" />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label="Mover abajo"
                disabled={!canMoveDown}
                onClick={onMoveDown}
              >
                <ChevronDown className="w-4 h-4" />
              </Button>
            </div>
          )}
        </div>
        <div className="flex items-center">
          {onDuplicate && (
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label="Duplicar"
              onClick={onDuplicate}
            >
              <Copy className="w-4 h-4" />
            </Button>
          )}
          {onRemove && (
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label="Eliminar"
              className="text-destructive hover:text-destructive hover:bg-destructive/10"
              onClick={onRemove}
            >
              <Trash2 className="w-4 h-4" />
            </Button>
          )}
        </div>
      </div>
      {children}
    </div>
  )
}
