'use client'

import type { ReactNode } from 'react'
import dynamic from 'next/dynamic'
import { toast } from 'sonner'
import { useTranslations } from 'next-intl'
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import type { useDocumentStore } from '@/hooks/use-document-store'
import type { CoverLetterData, CoverLetterSettings } from '@/types/cover-letter'
import type { DocumentKind } from '@/types/document'
import type { ResumeData, ResumeSettings } from '@/types/resume'
import { CommandPalette, type CommandActionGroup } from './command-palette'
import type { BuilderNamespace } from './editor-namespace'
import type { DocumentUi } from './use-document-ui'

// Dialogs are split out of the editor's main chunk; none of them is needed until the user opens one.
const TrackApplicationDialog = dynamic(() => import('@/components/applications/track-application-dialog').then((m) => m.TrackApplicationDialog), { ssr: false })
const HistoryDialog = dynamic(() => import('./history-dialog').then((m) => m.HistoryDialog), { ssr: false })
const ShareDialog = dynamic(() => import('./share-dialog').then((m) => m.ShareDialog), { ssr: false })
const ShortcutsDialog = dynamic(() => import('./shortcuts-dialog').then((m) => m.ShortcutsDialog), { ssr: false })

interface DocumentOverlaysProps {
  namespace: BuilderNamespace
  kind: DocumentKind
  ui: DocumentUi
  store: ReturnType<typeof useDocumentStore>
  data: ResumeData | CoverLetterData
  settings: ResumeSettings | CoverLetterSettings
  onLoadSample: () => void
  commandGroups: CommandActionGroup[]
  /** Dialogs only one of the editors has. */
  children?: ReactNode
}

/**
 * Everything that floats above the editor and is the same for a CV and a letter: the sample / rename / delete
 * confirmations, share, history, application tracking, the command palette and the shortcuts list.
 */
export function DocumentOverlays({ namespace, kind, ui, store, data, settings, onLoadSample, commandGroups, children }: DocumentOverlaysProps) {
  const t = useTranslations(namespace)
  const tCommon = useTranslations('common')
  const tHistory = useTranslations('editor.history')
  const { activeId } = store
  const activeDocument = store.documents.find((doc) => doc.id === activeId)

  const confirmRename = () => {
    const name = ui.renameValue.trim()
    if (name) store.renameDocument(activeId, name)
    ui.setRenameOpen(false)
  }

  return (
    <>
      <AlertDialog open={ui.confirmSampleOpen} onOpenChange={ui.setConfirmSampleOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('sampleConfirmTitle')}</AlertDialogTitle>
            <AlertDialogDescription>{t('sampleConfirmBody')}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{tCommon('cancel')}</AlertDialogCancel>
            <AlertDialogAction onClick={onLoadSample}>{t('sampleConfirmAction')}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Dialog open={ui.renameOpen} onOpenChange={ui.setRenameOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('renameDialogTitle')}</DialogTitle>
          </DialogHeader>
          <Input
            value={ui.renameValue}
            onChange={(e) => ui.setRenameValue(e.target.value)}
            placeholder={t('renameDialogPlaceholder')}
            onKeyDown={(e) => {
              if (e.key === 'Enter') confirmRename()
            }}
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => ui.setRenameOpen(false)}>{tCommon('cancel')}</Button>
            <Button onClick={confirmRename} disabled={!ui.renameValue.trim()}>{tCommon('save')}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={ui.deleteOpen} onOpenChange={ui.setDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('deleteDialogTitle', { name: activeDocument?.name ?? '' })}</AlertDialogTitle>
            <AlertDialogDescription>{t('deleteDialogBody')}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{tCommon('cancel')}</AlertDialogCancel>
            <AlertDialogAction onClick={() => store.deleteDocument(activeId)} className="bg-destructive text-white hover:bg-destructive/90">
              {tCommon('delete')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {children}
      <ShareDialog open={ui.shareOpen} onOpenChange={ui.setShareOpen} kind={kind} data={data} settings={settings} hasPhoto={data.personalInfo.photo != null} documentId={activeId} />
      <HistoryDialog
        open={ui.historyOpen}
        onOpenChange={ui.setHistoryOpen}
        docId={activeId}
        currentData={data}
        otherDocuments={ui.historyOpen ? store.documents.filter((doc) => doc.kind === kind && doc.id !== activeId) : undefined}
        onRestore={(restored) => {
          store.setActiveData(() => restored)
          toast.success(tHistory('restored'))
        }}
      />
      <TrackApplicationDialog open={ui.trackOpen} onOpenChange={ui.setTrackOpen} documents={store.documents} activeDocument={activeDocument} />
      <CommandPalette groups={commandGroups} />
      <ShortcutsDialog />
    </>
  )
}
