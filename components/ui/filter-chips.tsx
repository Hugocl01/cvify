'use client'

import { useId, useRef, type KeyboardEvent } from 'react'
import { m } from 'motion/react'
import { cn } from '@/lib/utils'

interface FilterChipsProps<T extends string> {
  value: T
  onChange: (value: T) => void
  options: { id: T; label: string }[]
  size?: 'md' | 'sm'
  className?: string
}

/**
 * Single-select chip row. The active "pill" is one shared element (layoutId) that glides
 * between chips with a spring, rather than each chip toggling its own background.
 */
export function FilterChips<T extends string>({ value, onChange, options, size = 'md', className }: FilterChipsProps<T>) {
  const group = useId()
  const refs = useRef<(HTMLButtonElement | null)[]>([])
  const activeIndex = Math.max(0, options.findIndex((option) => option.id === value))

  // Radio-group keyboard pattern: one tab stop (the selected chip), arrows move and select.
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const last = options.length - 1
    const next =
      event.key === 'ArrowRight' || event.key === 'ArrowDown' ? (activeIndex + 1) % options.length
      : event.key === 'ArrowLeft' || event.key === 'ArrowUp' ? (activeIndex - 1 + options.length) % options.length
      : event.key === 'Home' ? 0
      : event.key === 'End' ? last
      : -1
    if (next < 0) return
    event.preventDefault()
    onChange(options[next].id)
    refs.current[next]?.focus()
  }

  return (
    <div role="radiogroup" onKeyDown={onKeyDown} className={cn('flex flex-wrap items-center gap-1.5', className)}>
      {options.map((option, index) => {
        const active = option.id === value
        return (
          <button
            key={option.id}
            ref={(el) => {
              refs.current[index] = el
            }}
            type="button"
            role="radio"
            aria-checked={active}
            tabIndex={active ? 0 : -1}
            onClick={() => onChange(option.id)}
            className={cn(
              'relative rounded-full border font-medium transition-colors active:scale-[0.96]',
              size === 'md' ? 'px-3.5 py-1.5 text-[13px]' : 'px-3 py-1 text-xs',
              active
                ? 'border-transparent text-background'
                : 'border-border bg-card/60 text-muted-foreground hover:border-foreground/25 hover:text-foreground',
            )}
          >
            {active && (
              <m.span
                layoutId={`chip-${group}`}
                className="absolute inset-0 rounded-full bg-foreground"
                transition={{ type: 'spring', stiffness: 420, damping: 34 }}
              />
            )}
            <span className="relative">{option.label}</span>
          </button>
        )
      })}
    </div>
  )
}
