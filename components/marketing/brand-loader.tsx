'use client'

import { m } from 'motion/react'
import { LogoMark } from './logo'

/** Full-screen splash shown while a client-only screen reads localStorage / the URL fragment. */
export function BrandLoader() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background" role="status" aria-label="CVify">
      <m.div
        animate={{ scale: [1, 1.12, 1], rotate: [0, -6, 0] }}
        transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
      >
        <LogoMark className="size-10" />
      </m.div>
    </div>
  )
}
