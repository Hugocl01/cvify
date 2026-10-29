'use client'

import { m, useMotionValue, useSpring, useTransform, useReducedMotion } from 'motion/react'
import type { ReactNode, PointerEvent } from 'react'
import { cn } from '@/lib/utils'

/** Subtle 3D tilt toward the cursor, with spring physics. Disabled under reduced motion. */
export function Tilt({ children, className, max = 7 }: { children: ReactNode; className?: string; max?: number }) {
  const reduce = useReducedMotion()
  const px = useMotionValue(0)
  const py = useMotionValue(0)
  const spring = { stiffness: 220, damping: 18, mass: 0.5 }
  const rotateY = useSpring(useTransform(px, [-0.5, 0.5], [-max, max]), spring)
  const rotateX = useSpring(useTransform(py, [-0.5, 0.5], [max, -max]), spring)

  const handleMove = (e: PointerEvent<HTMLDivElement>) => {
    if (reduce || e.pointerType === 'touch') return
    const rect = e.currentTarget.getBoundingClientRect()
    px.set((e.clientX - rect.left) / rect.width - 0.5)
    py.set((e.clientY - rect.top) / rect.height - 0.5)
  }
  const reset = () => {
    px.set(0)
    py.set(0)
  }

  return (
    <m.div
      className={cn('[transform-style:preserve-3d] [perspective:900px]', className)}
      style={{ rotateX, rotateY }}
      onPointerMove={handleMove}
      onPointerLeave={reset}
    >
      {children}
    </m.div>
  )
}
