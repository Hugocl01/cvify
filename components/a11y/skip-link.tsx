'use client'

import { useEffect, useState } from 'react'

/**
 * "Skip to content" link. While a modal dialog or menu is open, Radix marks the rest of the page
 * `aria-hidden`; a focusable element inside an aria-hidden region is an accessibility error (assistive
 * tech can land on something it was told doesn't exist). Radix flags the open state with
 * `data-scroll-locked` on <body>, so the link leaves the tab order for exactly that time.
 */
export function SkipLink({ label }: { label: string }) {
  const [modalOpen, setModalOpen] = useState(false)

  useEffect(() => {
    const check = () => setModalOpen(document.body.hasAttribute('data-scroll-locked') || document.body.style.pointerEvents === 'none')
    check()
    const observer = new MutationObserver(check)
    observer.observe(document.body, { attributes: true, attributeFilter: ['data-scroll-locked', 'style'] })
    return () => observer.disconnect()
  }, [])

  return (
    <a
      href="#main"
      tabIndex={modalOpen ? -1 : 0}
      className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-lg focus:bg-foreground focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-background focus:shadow-lg"
    >
      {label}
    </a>
  )
}
