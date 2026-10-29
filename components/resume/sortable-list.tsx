'use client'

import type { ReactNode } from 'react'
import { useTranslations } from 'next-intl'
import {
  DndContext,
  closestCenter,
  PointerSensor,
  KeyboardSensor,
  useSensor,
  useSensors,
  type Announcements,
  type DragEndEvent,
  type ScreenReaderInstructions,
} from '@dnd-kit/core'
import {
  SortableContext,
  verticalListSortingStrategy,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
} from '@dnd-kit/sortable'
import { restrictToVerticalAxis, restrictToParentElement } from '@dnd-kit/modifiers'
import { CSS } from '@dnd-kit/utilities'

/**
 * Pointer + keyboard reordering for a vertical list, built on dnd-kit.
 *
 * Replaces the old native HTML5 `draggable` implementation, which never worked
 * on touch devices (iOS/Android Safari & Chrome silently ignore drag events on
 * plain elements) — so reordering only ever worked with a mouse.
 */
interface SortableListProps<T> {
  items: T[]
  getId: (item: T) => string
  /** Human-readable name for screen-reader announcements. Defaults to getId. */
  getLabel?: (item: T) => string
  onReorder: (items: T[]) => void
  children: ReactNode
}

export function SortableList<T>({ items, getId, getLabel = getId, onReorder, children }: SortableListProps<T>) {
  const t = useTranslations('editor.sortable')
  const screenReaderInstructions: ScreenReaderInstructions = {
    draggable: t('screenReaderInstructions'),
  }
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )

  const findLabel = (id: string | number) => {
    const item = items.find((it) => getId(it) === id)
    return item ? getLabel(item) : String(id)
  }

  const announcements: Announcements = {
    onDragStart: ({ active }) => t('pickedUp', { label: findLabel(active.id) }),
    onDragOver: ({ active, over }) =>
      over ? t('movedOver', { label: findLabel(active.id), overLabel: findLabel(over.id) }) : '',
    onDragEnd: ({ active, over }) =>
      over
        ? t('droppedOver', { label: findLabel(active.id), overLabel: findLabel(over.id) })
        : t('dropped', { label: findLabel(active.id) }),
    onDragCancel: ({ active }) => t('cancelled', { label: findLabel(active.id) }),
  }

  const handleDragEnd = (e: DragEndEvent) => {
    const { active, over } = e
    if (!over || active.id === over.id) return
    const oldIndex = items.findIndex((item) => getId(item) === active.id)
    const newIndex = items.findIndex((item) => getId(item) === over.id)
    if (oldIndex === -1 || newIndex === -1) return
    onReorder(arrayMove(items, oldIndex, newIndex))
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={handleDragEnd}
      modifiers={[restrictToVerticalAxis, restrictToParentElement]}
      accessibility={{ announcements, screenReaderInstructions }}
    >
      <SortableContext items={items.map(getId)} strategy={verticalListSortingStrategy}>
        {children}
      </SortableContext>
    </DndContext>
  )
}

interface DragHandleRenderProps {
  attributes: ReturnType<typeof useSortable>['attributes']
  listeners: ReturnType<typeof useSortable>['listeners']
  isDragging: boolean
}

interface SortableRowProps {
  id: string
  className?: string | ((drag: { isDragging: boolean }) => string)
  children: ReactNode | ((drag: DragHandleRenderProps) => ReactNode)
}

/** One row inside a `SortableList`. Renders its own drag transform/transition. */
export function SortableRow({ id, className, children }: SortableRowProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id })
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 10 : undefined,
  }
  const resolvedClassName = typeof className === 'function' ? className({ isDragging }) : className

  return (
    <div ref={setNodeRef} style={style} className={resolvedClassName}>
      {typeof children === 'function' ? children({ attributes, listeners, isDragging }) : children}
    </div>
  )
}
