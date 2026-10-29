'use client'

import { useTranslations } from 'next-intl'
import { toast } from 'sonner'
import { useRouter } from '@/i18n/routing'
import { applicationActions } from '@/lib/applications-store'
import { trackEvent } from '@/lib/analytics'
import { ApplicationDialog, blankApplication, type ApplicationDraft } from './application-dialog'
import type { CvifyDocument } from '@/types/document'

interface TrackApplicationDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  documents: CvifyDocument[]
  /** The document being edited: pre-selected as the CV or the letter of the new application. */
  activeDocument: CvifyDocument | undefined
}

/** "Register this application" straight from the editor, with the current CV or letter already linked. */
export function TrackApplicationDialog({ open, onOpenChange, documents, activeDocument }: TrackApplicationDialogProps) {
  const t = useTranslations('applications')
  const router = useRouter()

  const initial: ApplicationDraft = {
    ...blankApplication('applied'),
    resumeId: activeDocument?.kind === 'resume' ? activeDocument.id : '',
    letterId: activeDocument?.kind === 'cover-letter' ? activeDocument.id : '',
    // A letter already names the company and role it is for.
    company: activeDocument?.kind === 'cover-letter' ? activeDocument.data.recipient.companyName : '',
    role: activeDocument?.kind === 'cover-letter' ? activeDocument.data.recipient.role : '',
  }

  return (
    <ApplicationDialog
      key={activeDocument?.id ?? 'none'}
      open={open}
      onOpenChange={onOpenChange}
      initial={initial}
      isEditing={false}
      documents={documents}
      onSave={(draft) => {
        applicationActions.add(draft)
        trackEvent('application_added', { status: draft.status })
        onOpenChange(false)
        toast.success(t('tracked'), { action: { label: t('viewBoard'), onClick: () => router.push('/applications') } })
      }}
    />
  )
}
