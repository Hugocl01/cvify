'use client'

import { m, type HTMLMotionProps, type Variants } from 'motion/react'
import type { ReactNode } from 'react'

const EASE = [0.16, 1, 0.3, 1] as const

interface RevealProps extends Omit<HTMLMotionProps<'div'>, 'children'> {
  children: ReactNode
  /** Delay in ms (kept in ms to stay compatible with the previous CSS-based Reveal). */
  delay?: number
  /** Distance in px the element travels while fading in. */
  y?: number
  /** Animate on mount instead of when scrolled into view (for above-the-fold content). */
  immediate?: boolean
}

/** Fades and lifts children in, once, when they enter the viewport. */
export function Reveal({ children, delay = 0, y = 24, immediate = false, className, ...rest }: RevealProps) {
  const transition = { duration: 0.7, ease: EASE, delay: delay / 1000 }
  const hidden = { opacity: 0, y, filter: 'blur(6px)' }
  const shown = { opacity: 1, y: 0, filter: 'blur(0px)' }

  return (
    <m.div
      className={className}
      initial={hidden}
      {...(immediate
        ? { animate: shown }
        : { whileInView: shown, viewport: { once: true, amount: 0.15, margin: '0px 0px -40px 0px' } })}
      transition={transition}
      {...rest}
    >
      {children}
    </m.div>
  )
}

const containerVariants: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.07, delayChildren: 0.05 } },
}

const itemVariants: Variants = {
  hidden: { opacity: 0, y: 20, scale: 0.98 },
  show: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.6, ease: EASE } },
}

/** Parent that staggers its `StaggerItem` children as it scrolls into view. */
export function Stagger({
  children,
  className,
  immediate = false,
  ...rest
}: { children: ReactNode; className?: string; immediate?: boolean } & Omit<HTMLMotionProps<'div'>, 'children'>) {
  return (
    <m.div
      className={className}
      variants={containerVariants}
      initial="hidden"
      {...(immediate ? { animate: 'show' } : { whileInView: 'show', viewport: { once: true, amount: 0.1 } })}
      {...rest}
    >
      {children}
    </m.div>
  )
}

export function StaggerItem({
  children,
  className,
  ...rest
}: { children: ReactNode; className?: string } & Omit<HTMLMotionProps<'div'>, 'children'>) {
  return (
    <m.div className={className} variants={itemVariants} {...rest}>
      {children}
    </m.div>
  )
}
