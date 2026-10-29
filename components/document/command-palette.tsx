'use client'

import { useEffect, useState } from 'react'
import { useTranslations } from 'next-intl'
import type { LucideIcon } from 'lucide-react'
import {
  CommandDialog,
  CommandInput,
  CommandList,
  CommandEmpty,
  CommandGroup,
  CommandItem,
  CommandShortcut,
} from '@/components/ui/command'

export interface CommandAction {
  id: string
  label: string
  icon?: LucideIcon
  shortcut?: string
  onSelect: () => void
}

export interface CommandActionGroup {
  heading: string
  actions: CommandAction[]
}

/**
 * Ctrl/Cmd+K quick-command palette — switch documents, create/duplicate/
 * export/share, jump to the gallery or dashboard, without reaching for the
 * mouse. Self-contained: owns its own open state and the Ctrl/Cmd+K
 * listener, so a builder just renders it with its list of actions.
 */
export function CommandPalette({ groups }: { groups: CommandActionGroup[] }) {
  const t = useTranslations('editor.commandPalette')
  const [open, setOpen] = useState(false)

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setOpen((prev) => !prev)
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [])

  const run = (action: CommandAction) => {
    setOpen(false)
    action.onSelect()
  }

  return (
    <CommandDialog open={open} onOpenChange={setOpen} title={t('title')} description={t('description')}>
      <CommandInput placeholder={t('placeholder')} />
      <CommandList>
        <CommandEmpty>{t('empty')}</CommandEmpty>
        {groups.map((group) => (
          <CommandGroup key={group.heading} heading={group.heading}>
            {group.actions.map((action) => {
              const Icon = action.icon
              return (
                <CommandItem key={action.id} value={action.label} onSelect={() => run(action)}>
                  {Icon && <Icon />}
                  <span>{action.label}</span>
                  {action.shortcut && <CommandShortcut>{action.shortcut}</CommandShortcut>}
                </CommandItem>
              )
            })}
          </CommandGroup>
        ))}
      </CommandList>
    </CommandDialog>
  )
}
