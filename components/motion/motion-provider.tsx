'use client'

import { LazyMotion, MotionConfig } from 'motion/react'
import type { ReactNode } from 'react'

const loadFeatures = () => import('./features').then((mod) => mod.default)

/**
 * One provider for the whole app: animation features are fetched after first paint
 * (so they never block the initial render) and `reducedMotion="user"` makes every
 * `m.*` component honour the OS "reduce motion" setting without per-component code.
 */
export function MotionProvider({ children }: { children: ReactNode }) {
  return (
    <LazyMotion features={loadFeatures} strict>
      <MotionConfig reducedMotion="user">{children}</MotionConfig>
    </LazyMotion>
  )
}
