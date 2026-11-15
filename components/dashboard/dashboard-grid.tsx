'use client'

import { useState } from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { AnimatePresence, m } from 'motion/react'
import { Search, X, FileText, Mail, MoreVertical, Copy, Pencil, Trash2, Plus, LayoutGrid, TriangleAlert } from 'lucide-react'
import { useSharedDocumentStore } from '@/components/document/document-store-provider'
import { Link, useRouter } from '@/i18n/routing'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Empty, EmptyHeader, EmptyMedia, EmptyTitle, EmptyDescription, EmptyContent } from '@/components/ui/empty'
import { InputGroup, InputGroupAddon, InputGroupInput, InputGroupButton } from '@/components/ui/input-group'
import { Skeleton } from '@/components/ui/skeleton'
import { Badge } from '@/components/ui/badge'
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert'
import { getBackupReminderDays } from '@/lib/backup-tracker'
import { BackupCard } from './backup-card'
import { SyncCard } from './sync-card'
import { TemplateThumb } from '@/components/template-gallery/template-thumb'
import { FilterChips } from '@/components/ui/filter-chips'
import { Spotlight } from '@/components/motion/spotlight'
import { Reveal } from '@/components/motion/reveal'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import type { CvifyDocument, DocumentKind } from '@/types/document'

type Filter = 'all' | DocumentKind

// How many days without a re-importable (.cvify.json) backup before the
// dashboard nags about it — everything lives only in this browser's
// localStorage, so this is the one real "you could lose this" risk.
const BACKUP_REMINDER_THRESHOLD_DAYS = 14

export function DashboardGrid() {
  const t = useTranslations('dashboard')
  const tCommon = useTranslations('common')
  const tGallery = useTranslations('templateGallery')
  const locale = useLocale()
  const router = useRouter()
  const store = useSharedDocumentStore()
  const [filter, setFilter] = useState<Filter>('all')
  const [query, setQuery] = useState('')
  const [renameTarget, setRenameTarget] = useState<CvifyDocument | null>(null)
  const [renameValue, setRenameValue] = useState('')
  const [deleteTarget, setDeleteTarget] = useState<CvifyDocument | null>(null)
  const [backupNoticeDismissed, setBackupNoticeDismissed] = useState(false)

  if (!store.isLoaded) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {Array.from({ length: 3 }).map((_, i) => (
          // Same box as a loaded card (rounded-2xl, p-5, h-32 thumb, title, badge row, button) so nothing jumps when the store loads.
          <div key={i} className="flex flex-col rounded-2xl border bg-card p-5 shadow-[var(--shadow-lift)]">
            <Skeleton className="mb-4 h-32 w-full rounded-xl" />
            <Skeleton className="h-4 w-2/3" />
            <Skeleton className="mb-4 mt-2 h-3.5 w-1/2" />
            <Skeleton className="h-8 w-full rounded-lg" />
          </div>
        ))}
      </div>
    )
  }

  const handleOpen = (doc: CvifyDocument) => {
    store.switchDocument(doc.id)
    router.push('/editor')
  }

  const handleConfirmRename = () => {
    const name = renameValue.trim()
    if (renameTarget && name) store.renameDocument(renameTarget.id, name)
    setRenameTarget(null)
  }

  if (store.documents.length === 0) {
    return (
      <Empty className="chrome-in border border-dashed rounded-2xl max-w-md mx-auto md:p-12 bg-card/50">
        <EmptyHeader>
          <m.div
            animate={{ y: [0, -8, 0], rotate: [-2, 2, -2] }}
            transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
            className="mb-2 grid size-16 place-items-center rounded-2xl border bg-card shadow-[var(--shadow-lift)]"
          >
            <FileText className="size-7 text-brand" strokeWidth={1.4} />
          </m.div>
          <EmptyTitle>{t('emptyTitle')}</EmptyTitle>
          <EmptyDescription>{t('emptyBody')}</EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Button asChild>
            <Link href="/templates">
              <LayoutGrid className="w-4 h-4" />
              {t('emptyCta')}
            </Link>
          </Button>
        </EmptyContent>
      </Empty>
    )
  }

  const needle = query.trim().toLowerCase()
  const visible = store.documents
    .filter((doc) => filter === 'all' || doc.kind === filter)
    .filter((doc) => !needle || doc.name.toLowerCase().includes(needle))
    .slice()
    .sort((a, b) => b.updatedAt - a.updatedAt)

  const chips: { id: Filter; label: string }[] = [
    { id: 'all', label: tGallery('filterAll') },
    { id: 'resume', label: tGallery('filterResumes') },
    { id: 'cover-letter', label: tGallery('filterCoverLetters') },
  ]

  const backupReminderDays = getBackupReminderDays()
  const showBackupReminder =
    !backupNoticeDismissed && backupReminderDays !== null && backupReminderDays >= BACKUP_REMINDER_THRESHOLD_DAYS

  return (
    <>
      {showBackupReminder && (
        <Alert className="mb-6">
          <TriangleAlert />
          <AlertTitle>{t('backupReminderTitle')}</AlertTitle>
          <AlertDescription>
            <p>{t('backupReminderBody', { days: backupReminderDays })}</p>
            <Button size="sm" variant="outline" className="mt-2" onClick={() => setBackupNoticeDismissed(true)}>
              {t('backupReminderDismiss')}
            </Button>
          </AlertDescription>
        </Alert>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center gap-3 mb-6">
        <InputGroup className="flex-1 max-w-xs bg-card">
          <InputGroupAddon>
            <Search className="w-4 h-4" strokeWidth={1.75} />
          </InputGroupAddon>
          <InputGroupInput
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label={t('searchLabel')}
            placeholder={t('searchPlaceholder')}
          />
          {query && (
            <InputGroupAddon align="inline-end">
              <InputGroupButton size="icon-xs" aria-label={tGallery('resetSearch')} onClick={() => setQuery('')}>
                <X className="w-3.5 h-3.5" />
              </InputGroupButton>
            </InputGroupAddon>
          )}
        </InputGroup>

        <FilterChips value={filter} onChange={setFilter} options={chips} />

        <Button asChild variant="outline" className="sm:ml-auto">
          <Link href="/templates">
            <Plus className="w-4 h-4" />
            {t('newCta')}
          </Link>
        </Button>
      </div>

      {visible.length === 0 ? (
        <Empty className="border rounded-xl md:p-10">
          <EmptyMedia variant="icon">
            <Search />
          </EmptyMedia>
          <EmptyTitle className="text-sm font-normal text-muted-foreground">{t('noResults')}</EmptyTitle>
        </Empty>
      ) : (
        <m.div layout className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <AnimatePresence mode="popLayout" initial>
          {visible.map((doc, i) => (
            <m.div
              key={doc.id}
              layout="position"
              initial={{ opacity: 0, y: 24, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9, transition: { duration: 0.2 } }}
              transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1], delay: Math.min(i, 8) * 0.05 }}
              whileHover={{ y: -4 }}
            >
              <Spotlight className="group relative flex h-full flex-col rounded-2xl border bg-card p-5 shadow-[var(--shadow-lift)] transition-shadow duration-300 hover:shadow-[var(--shadow-lift-hover)]">
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <button
                      aria-label={tCommon('moreOptions')}
                      className="absolute top-3 right-3 z-10 text-muted-foreground hover:text-foreground transition-colors p-1 rounded-full bg-card/90"
                    >
                      <MoreVertical className="w-4 h-4" />
                    </button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem onClick={() => store.duplicateDocument(doc.id)}>
                      <Copy className="w-4 h-4" />
                      {t('duplicate')}
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() => {
                        setRenameValue(doc.name)
                        setRenameTarget(doc)
                      }}
                    >
                      <Pencil className="w-4 h-4" />
                      {t('rename')}
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() => setDeleteTarget(doc)}
                      className="text-destructive focus:text-destructive"
                    >
                      <Trash2 className="w-4 h-4" />
                      {t('delete')}
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>

                {/* Same fixed-height, centered, clipped box as the template gallery
                    (template-gallery-grid.tsx) — a plain CSS `scale()` doesn't grow
                    the box it's applied to, so without this the thumb visually bled
                    into the padding above and the title below. */}
                <div className="mb-4 flex h-32 items-center justify-center overflow-hidden rounded-xl bg-muted/60 transition-colors duration-300 group-hover:bg-brand-soft">
                  <div className="scale-[1.6] transition-transform duration-500 ease-[var(--ease-out-expo)] group-hover:scale-[1.75] group-hover:-rotate-2">
                    <TemplateThumb id={doc.settings.template} color={doc.settings.primaryColor} />
                  </div>
                </div>

                <button className="text-left" onClick={() => handleOpen(doc)}>
                  <p className="text-[14px] font-medium tracking-tight truncate">{doc.name}</p>
                  <div className="flex items-center gap-1.5 mt-1.5 mb-4">
                    <Badge variant="secondary" className="text-[10px] px-1.5 py-0 h-4.5">
                      {doc.kind === 'resume' ? <FileText /> : <Mail />}
                      {doc.kind === 'resume' ? tGallery('resumeBadge') : tGallery('coverLetterBadge')}
                    </Badge>
                    <span className="text-[11px] text-muted-foreground">
                      {t('updatedAt', { date: new Date(doc.updatedAt).toLocaleDateString(locale) })}
                    </span>
                  </div>
                </button>

                <Button size="sm" variant="outline" onClick={() => handleOpen(doc)}>
                  {t('open')}
                </Button>
              </Spotlight>
            </m.div>
          ))}
          </AnimatePresence>
        </m.div>
      )}

      <Reveal y={28}>
        <BackupCard store={store} />
        <SyncCard store={store} />
      </Reveal>

      <Dialog open={renameTarget !== null} onOpenChange={(open) => !open && setRenameTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('renameDialogTitle')}</DialogTitle>
          </DialogHeader>
          <Input
            value={renameValue}
            onChange={(e) => setRenameValue(e.target.value)}
            placeholder={t('renameDialogPlaceholder')}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleConfirmRename()
            }}
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => setRenameTarget(null)}>{tCommon('cancel')}</Button>
            <Button onClick={handleConfirmRename} disabled={!renameValue.trim()}>{tCommon('save')}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={deleteTarget !== null} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('deleteDialogTitle', { name: deleteTarget?.name ?? '' })}</AlertDialogTitle>
            <AlertDialogDescription>{t('deleteDialogBody')}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{tCommon('cancel')}</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (deleteTarget) store.deleteDocument(deleteTarget.id)
                setDeleteTarget(null)
              }}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {tCommon('delete')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
