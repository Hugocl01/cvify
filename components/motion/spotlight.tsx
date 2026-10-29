'use client'

import { useRef, type HTMLAttributes, type PointerEvent } from 'react'
import { cn } from '@/lib/utils'

/**
 * Surface whose hover glow and hairline border follow the cursor (see `.spotlight` and
 * `.edge-glow` in globals.css). The pointer position goes straight into CSS variables, so
 * moving the mouse never triggers a React re-render.
 */
export function Spotlight({ className, onPointerMove, ...props }: HTMLAttributes<HTMLDivElement>) {
  const ref = useRef<HTMLDivElement>(null)

  const handleMove = (e: PointerEvent<HTMLDivElement>) => {
    const el = ref.current
    if (el) {
      const rect = el.getBoundingClientRect()
      el.style.setProperty('--mx', `${e.clientX - rect.left}px`)
      el.style.setProperty('--my', `${e.clientY - rect.top}px`)
    }
    onPointerMove?.(e)
  }

  return <div ref={ref} onPointerMove={handleMove} className={cn('spotlight edge-glow', className)} {...props} />
}
