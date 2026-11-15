'use client'

import type { ReactNode } from 'react'
import { useTranslations } from 'next-intl'
import { Briefcase as BriefcaseIcon, Check, ChevronDown, Copy, Download, History as HistoryIcon, LayoutGrid, LayoutList, Pencil, Plus, Redo2, Share2, Trash2, Undo2, Upload } from 'lucide-react'
import { Link } from '@/i18n/routing'
import { LogoMark } from '@/components/marketing/logo'
import { Button } from '@/components/ui/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import type { SaveStatus } from '@/hooks/use-document-store'
import type { CvifyDocument } from '@/types/document'
import { SaveIndicator } from './save-indicator'
import type { BuilderNamespace } from './editor-namespace'

interface EditorHeaderProps {
  namespace: BuilderNamespace
  documents: CvifyDocument[]
  activeId: string
  activeName?: string
  saveStatus: SaveStatus
  canUndo: boolean
  canRedo: boolean
  onUndo: () => void
  onRedo: () => void
  onSwitch: (id: string) => void
  onCreate: () => void
  onDuplicate: () => void
  onRename: () => void
  onExport: () => void
  onImportFile: () => void
  onShare: () => void
  onTrack: () => void
  onHistory: () => void
  onDelete: () => void
  /** Extra menu entries right after "Import from file" / right after "Share". */
  afterImport?: ReactNode
  afterShare?: ReactNode
  /** Under the document menu (progress meter, hidden file inputs). */
  below?: ReactNode
  /** On the right, after undo/redo. */
  actions?: ReactNode
}

/** The top of the form panel, the same in both editors: logo, the document menu, save status and undo/redo. */
export function EditorHeader({
  namespace, documents, activeId, activeName, saveStatus, canUndo, canRedo, onUndo, onRedo,
  onSwitch, onCreate, onDuplicate, onRename, onExport, onImportFile, onShare, onTrack, onHistory, onDelete,
  afterImport, afterShare, below, actions,
}: EditorHeaderProps) {
  const t = useTranslations(namespace)
  const tGallery = useTranslations('templateGallery')
  const tDashboard = useTranslations('dashboard')
  const tHistory = useTranslations('editor.history')
  const tTrack = useTranslations('applications')

  return (
    <div className="px-6 md:px-8 py-5 border-b flex flex-wrap items-end justify-between gap-x-4 gap-y-3">
      <div className="min-w-0 flex-1 basis-40">
        <h1 className="font-editorial flex items-center gap-2 text-[21px] leading-none">
          <Link href="/" aria-label="CVify" className="transition-transform duration-500 ease-[var(--ease-out-expo)] hover:rotate-[-8deg] hover:scale-110">
            <LogoMark className="size-6" />
          </Link>
          CVify
        </h1>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="flex items-center gap-1.5 text-[13px] text-muted-foreground mt-2 hover:text-foreground transition-colors max-w-full">
              <span className="truncate">{activeName ?? t('defaultDocumentName')}</span>
              <ChevronDown className="w-3.5 h-3.5 shrink-0" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-64">
            <DropdownMenuLabel>{t('myDocuments')}</DropdownMenuLabel>
            <DropdownMenuSeparator />
            {documents.map((doc) => (
              <DropdownMenuItem key={doc.id} onClick={() => onSwitch(doc.id)} className="flex items-center justify-between gap-2">
                <span className="truncate">{doc.name}</span>
                {doc.id === activeId && <Check className="w-4 h-4 shrink-0" />}
              </DropdownMenuItem>
            ))}
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={onCreate}>
              <Plus className="w-4 h-4" />
              {t('newDocument')}
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <Link href="/templates">
                <LayoutGrid className="w-4 h-4" />
                {tGallery('navLink')}
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <Link href="/dashboard">
                <LayoutList className="w-4 h-4" />
                {tDashboard('navLink')}
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem onClick={onDuplicate}>
              <Copy className="w-4 h-4" />
              {t('duplicateCurrent')}
            </DropdownMenuItem>
            <DropdownMenuItem onClick={onRename}>
              <Pencil className="w-4 h-4" />
              {t('renameCurrent')}
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={onExport}>
              <Download className="w-4 h-4" />
              {t('exportCurrent')}
            </DropdownMenuItem>
            <DropdownMenuItem onClick={onImportFile}>
              <Upload className="w-4 h-4" />
              {t('importFromFile')}
            </DropdownMenuItem>
            {afterImport}
            <DropdownMenuItem onClick={onShare}>
              <Share2 className="w-4 h-4" />
              {t('shareCurrent')}
            </DropdownMenuItem>
            {afterShare}
            <DropdownMenuItem onClick={onTrack}>
              <BriefcaseIcon className="w-4 h-4" />
              {tTrack('trackMenu')}
            </DropdownMenuItem>
            <DropdownMenuItem onClick={onHistory}>
              <HistoryIcon className="w-4 h-4" />
              {tHistory('open')}
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={onDelete} className="text-destructive focus:text-destructive">
              <Trash2 className="w-4 h-4" />
              {t('deleteCurrent')}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
        {below}
      </div>
      <div className="ml-auto flex flex-wrap items-center justify-end gap-x-3 gap-y-1">
        <SaveIndicator status={saveStatus} />
        <div className="flex items-center gap-0.5">
          <Tooltip>
            <TooltipTrigger asChild>
              <Button type="button" variant="ghost" size="icon-sm" disabled={!canUndo} onClick={onUndo} aria-label={t('undo')}>
                <Undo2 className="w-4 h-4" strokeWidth={1.75} />
              </Button>
            </TooltipTrigger>
            <TooltipContent>{t('undo')}</TooltipContent>
          </Tooltip>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button type="button" variant="ghost" size="icon-sm" disabled={!canRedo} onClick={onRedo} aria-label={t('redo')}>
                <Redo2 className="w-4 h-4" strokeWidth={1.75} />
              </Button>
            </TooltipTrigger>
            <TooltipContent>{t('redo')}</TooltipContent>
          </Tooltip>
        </div>
        {actions}
      </div>
    </div>
  )
}
