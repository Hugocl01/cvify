'use client'

import { useEffect, useState, useSyncExternalStore } from 'react'
import { useTranslations } from 'next-intl'
import { Keyboard } from 'lucide-react'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Tooltip, TooltipTrigger, TooltipContent } from '@/components/ui/tooltip'
import { Kbd, KbdGroup } from '@/components/ui/kbd'
import { isMacPlatform } from '@/lib/platform'

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  return target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable
}

/**
 * A small always-visible "?" trigger plus the cheat-sheet of every global
 * editor shortcut it opens. The "?" key itself also opens it — guarded
 * against firing while a text field is focused, since "?" is a literal
 * character someone might actually be typing.
 */
export function ShortcutsDialog() {
  const t = useTranslations('editor.shortcuts')
  const [open, setOpen] = useState(false)
  // The platform is only knowable in the browser; the server render assumes non-Mac.
  const mac = useSyncExternalStore(
    () => () => {},
    isMacPlatform,
    () => false,
  )

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key !== '?' || e.metaKey || e.ctrlKey || e.altKey) return
      if (isEditableTarget(e.target)) return
      e.preventDefault()
      setOpen((prev) => !prev)
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [])

  const mod = mac ? '⌘' : 'Ctrl'
  const shortcuts: { keys: string[]; label: string }[] = [
    { keys: [mod, 'K'], label: t('commandPalette') },
    { keys: [mod, 'S'], label: t('downloadPdf') },
    { keys: [mod, 'Z'], label: t('undo') },
    { keys: [mod, 'Shift', 'Z'], label: t('redo') },
    { keys: ['?'], label: t('showShortcuts') },
  ]

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <Tooltip>
        <TooltipTrigger asChild>
          <DialogTrigger asChild>
            <button
              type="button"
              aria-label={t('title')}
              className="no-print fixed bottom-5 right-5 z-30 hidden md:flex w-9 h-9 rounded-full border bg-card text-muted-foreground shadow-sm items-center justify-center hover:text-foreground hover:border-foreground/30 transition-colors"
            >
              <Keyboard className="w-4 h-4" strokeWidth={1.75} />
            </button>
          </DialogTrigger>
        </TooltipTrigger>
        <TooltipContent side="left">{t('title')}</TooltipContent>
      </Tooltip>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t('title')}</DialogTitle>
        </DialogHeader>
        <div className="divide-y divide-border">
          {shortcuts.map((s) => (
            <div key={s.label} className="flex items-center justify-between py-2.5 text-sm">
              <span>{s.label}</span>
              <KbdGroup>
                {s.keys.map((key) => (
                  <Kbd key={key}>{key}</Kbd>
                ))}
              </KbdGroup>
            </div>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  )
}
