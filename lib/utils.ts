import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function moveItem<T>(list: T[], from: number, to: number): T[] {
  if (to < 0 || to >= list.length) return list
  const next = [...list]
  const [item] = next.splice(from, 1)
  next.splice(to, 0, item)
  return next
}

/** Inserts a copy of the item with the given `id` right after it, with a fresh id. */
export function duplicateItem<T extends { id: string }>(list: T[], id: string): T[] {
  const i = list.findIndex((item) => item.id === id)
  if (i === -1) return list
  const next = [...list]
  next.splice(i + 1, 0, { ...next[i], id: crypto.randomUUID() })
  return next
}
