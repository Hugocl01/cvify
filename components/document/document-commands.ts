'use client'

import { Copy, FileText, LayoutGrid, LayoutList, Pencil, Plus, Trash2 } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useRouter } from '@/i18n/routing'
import type { CvifyDocument } from '@/types/document'
import type { CommandActionGroup } from './command-palette'
import type { BuilderNamespace } from './editor-namespace'

interface DocumentCommandsOptions {
  namespace: BuilderNamespace
  documents: CvifyDocument[]
  activeId: string
  onSwitch: (id: string) => void
  onCreate: () => void
  onDuplicate: () => void
  onRename: () => void
  onDelete: () => void
}

/** The command-palette groups that are the same in both editors; each editor adds its own export and editor groups between them. */
export function useDocumentCommands({ namespace, documents, activeId, onSwitch, onCreate, onDuplicate, onRename, onDelete }: DocumentCommandsOptions): { documents: CommandActionGroup; navigation: CommandActionGroup } {
  const t = useTranslations(namespace)
  const tCommand = useTranslations('editor.commandPalette')
  const tGallery = useTranslations('templateGallery')
  const tDashboard = useTranslations('dashboard')
  const router = useRouter()

  return {
    documents: {
      heading: tCommand('groupDocuments'),
      actions: [
        ...documents
          .filter((doc) => doc.id !== activeId)
          .map((doc) => ({
            id: `switch-${doc.id}`,
            label: tCommand('switchTo', { name: doc.name }),
            icon: FileText,
            onSelect: () => onSwitch(doc.id),
          })),
        { id: 'new', label: t('newDocument'), icon: Plus, onSelect: onCreate },
        { id: 'duplicate', label: t('duplicateCurrent'), icon: Copy, onSelect: onDuplicate },
        { id: 'rename', label: t('renameCurrent'), icon: Pencil, onSelect: onRename },
        { id: 'delete', label: t('deleteCurrent'), icon: Trash2, onSelect: onDelete },
      ],
    },
    navigation: {
      heading: tCommand('groupNavigation'),
      actions: [
        { id: 'gallery', label: tGallery('navLink'), icon: LayoutGrid, onSelect: () => router.push('/templates') },
        { id: 'dashboard', label: tDashboard('navLink'), icon: LayoutList, onSelect: () => router.push('/dashboard') },
      ],
    },
  }
}
