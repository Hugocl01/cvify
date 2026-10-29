'use client'

import { useRef } from 'react'
import { useTranslations } from 'next-intl'
import { AnimatePresence, m } from 'motion/react'
import { toast } from 'sonner'
import { Download, HardDriveDownload, Upload, ShieldCheck } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useAutoBackup } from '@/hooks/use-auto-backup'
import { buildBundle, parseBundleFull } from '@/lib/backup-bundle'
import { useApplications } from '@/hooks/use-applications'
import { downloadJson, ImportError, MAX_IMPORT_BYTES } from '@/lib/document-io'
import { recordBackup } from '@/lib/backup-tracker'
import { trackEvent } from '@/lib/analytics'
import type { useDocumentStore } from '@/hooks/use-document-store'

export function BackupCard({ store }: { store: ReturnType<typeof useDocumentStore> }) {
  const t = useTranslations('dashboard.backup')
  const tIo = useTranslations('io')
  const inputRef = useRef<HTMLInputElement>(null)
  const { applications, merge } = useApplications()
  const auto = useAutoBackup(store.documents, applications ?? [])

  const exportAll = () => {
    downloadJson(buildBundle(store.documents, applications ?? []), 'cvify-backup.json')
    recordBackup()
    trackEvent('document_exported', { format: 'backup' })
    toast.success(t('exported', { count: store.documents.length }))
  }

  const importFile = async (file: File | undefined) => {
    if (!file) return
    try {
      if (file.size > MAX_IMPORT_BYTES) throw new ImportError('tooLarge')
      const { documents, applications: importedApps } = parseBundleFull(await file.text())
      if (documents.length > 0) store.importDocuments(documents)
      const addedApps = merge(importedApps)
      trackEvent('document_imported', { source: 'backup' })
      toast.success(t('imported', { count: documents.length + addedApps }))
    } catch (e) {
      toast.error(e instanceof ImportError ? tIo(e.code) : tIo('incompleteOrDamaged'))
    }
  }

  const state = auto.state
  const handleAuto = async () => {
    if (state.status === 'active') {
      await auto.disable()
      toast(t('autoDisabled'))
    } else if (state.status === 'needs-permission') {
      if (await auto.resume()) toast.success(t('autoResumed'))
    } else if (await auto.enable()) {
      trackEvent('auto_backup_enabled')
      toast.success(t('autoEnabled'))
    }
  }

  return (
    <section className="mt-10 rounded-2xl border bg-card p-6 shadow-[var(--shadow-lift)]">
      <div className="flex flex-wrap items-start justify-between gap-6">
        <div className="max-w-md">
          <h2 className="mb-1 flex items-center gap-2 text-[15px] font-medium tracking-tight">
            <ShieldCheck className="size-4 text-brand" strokeWidth={1.75} />
            {t('title')}
          </h2>
          <p className="text-[13px] leading-relaxed text-muted-foreground">{t('body')}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={exportAll} disabled={store.documents.length === 0}>
            <Download />
            {t('exportAll')}
          </Button>
          <Button variant="outline" size="sm" onClick={() => inputRef.current?.click()}>
            <Upload />
            {t('import')}
          </Button>
          <input
            ref={inputRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(e) => {
              void importFile(e.target.files?.[0])
              e.target.value = ''
            }}
          />
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t pt-5">
        {state.status === 'unsupported' ? (
          <p className="text-[12.5px] text-muted-foreground">{t('autoUnsupported')}</p>
        ) : (
          <>
            <div className="flex items-center gap-2.5 text-[13px]">
              <span className="relative grid size-2 place-items-center">
                {/* Active: a soft ring keeps pinging so it reads as "running". Any change of state pops the dot. */}
                {state.status === 'active' && <span aria-hidden className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-500/60 motion-reduce:hidden" />}
                <m.span
                  key={state.status}
                  initial={{ scale: 0.3 }}
                  animate={{ scale: 1 }}
                  transition={{ type: 'spring', stiffness: 500, damping: 20 }}
                  className={`relative size-2 rounded-full ${
                    state.status === 'active' ? 'bg-emerald-500' : state.status === 'needs-permission' ? 'bg-amber-500' : 'bg-muted-foreground/40'
                  }`}
                />
              </span>
              <AnimatePresence mode="wait" initial={false}>
                <m.span
                  key={state.status}
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.18 }}
                  className="text-muted-foreground"
                >
                  {state.status === 'active'
                    ? t('autoActive', { file: state.fileName })
                    : state.status === 'needs-permission'
                      ? t('autoNeedsPermission', { file: state.fileName })
                      : t('autoOff')}
                </m.span>
              </AnimatePresence>
            </div>
            <Button size="sm" variant={state.status === 'active' ? 'ghost' : 'default'} onClick={handleAuto}>
              <HardDriveDownload />
              {state.status === 'active' ? t('autoDisable') : state.status === 'needs-permission' ? t('autoResume') : t('autoEnable')}
            </Button>
          </>
        )}
      </div>
    </section>
  )
}
