'use client'

import { useState } from 'react'
import { Pause, Play } from 'lucide-react'
import { useTranslations } from 'next-intl'

/** Pause/play for the template marquee: moving content that lasts over 5 seconds needs a way to stop it. */
export function MarqueeToggle({ targetId }: { targetId: string }) {
  const t = useTranslations('landing')
  const [paused, setPaused] = useState(false)

  const toggle = () => {
    const next = !paused
    document.getElementById(targetId)?.classList.toggle('marquee-paused', next)
    setPaused(next)
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={paused}
      className="inline-flex items-center gap-1.5 rounded-full border bg-card px-3 py-1.5 text-[12px] text-muted-foreground transition-colors hover:text-foreground active:scale-95"
    >
      {paused ? <Play className="size-3" /> : <Pause className="size-3" />}
      {paused ? t('marqueePlay') : t('marqueePause')}
    </button>
  )
}
