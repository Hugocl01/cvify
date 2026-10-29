'use client'

import { useState } from 'react'
import { useTranslations } from 'next-intl'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { FOLLOW_UP_DAYS, addDays, todayIso } from '@/lib/applications'
import { APPLICATION_STATUSES, type ApplicationStatus, type JobApplication } from '@/types/application'
import type { CvifyDocument } from '@/types/document'
import { DatePicker } from '@/components/date-picker/date-picker'

export type ApplicationDraft = Omit<JobApplication, 'id' | 'updatedAt'>

const NONE = 'none'

export function blankApplication(status: ApplicationStatus = 'applied'): ApplicationDraft {
  const date = todayIso()
  return { company: '', role: '', status, url: '', date, notes: '', followUpDate: status === 'applied' ? addDays(date, FOLLOW_UP_DAYS) : '', resumeId: '', letterId: '' }
}

interface ApplicationDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Draft to start from; the dialog is remounted per open (see `key`), so this is read once. */
  initial: ApplicationDraft
  isEditing: boolean
  documents: CvifyDocument[]
  onSave: (draft: ApplicationDraft) => void
}

export function ApplicationDialog({ open, onOpenChange, initial, isEditing, documents, onSave }: ApplicationDialogProps) {
  const t = useTranslations('applications')
  const [draft, setDraft] = useState<ApplicationDraft>(initial)
  const set = <K extends keyof ApplicationDraft>(key: K, value: ApplicationDraft[K]) => setDraft((d) => ({ ...d, [key]: value }))

  const resumes = documents.filter((d) => d.kind === 'resume')
  const letters = documents.filter((d) => d.kind === 'cover-letter')
  const canSave = draft.company.trim() !== '' || draft.role.trim() !== ''

  const docSelect = (label: string, value: string, options: CvifyDocument[], onChange: (v: string) => void) => (
    <div className="space-y-1.5">
      <Label className="text-xs text-muted-foreground">{label}</Label>
      <Select value={value || NONE} onValueChange={(v) => onChange(v === NONE ? '' : v)}>
        <SelectTrigger className="w-full" aria-label={label}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={NONE}>{t('noDocument')}</SelectItem>
          {options.map((doc) => (
            <SelectItem key={doc.id} value={doc.id}>
              {doc.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{isEditing ? t('editTitle') : t('addTitle')}</DialogTitle>
        </DialogHeader>

        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault()
            if (canSave) onSave({ ...draft, company: draft.company.trim(), role: draft.role.trim() })
          }}
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="app-company" className="text-xs text-muted-foreground">{t('company')}</Label>
              <Input id="app-company" autoFocus value={draft.company} onChange={(e) => set('company', e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="app-role" className="text-xs text-muted-foreground">{t('role')}</Label>
              <Input id="app-role" value={draft.role} onChange={(e) => set('role', e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground">{t('status')}</Label>
              <Select
                value={draft.status}
                onValueChange={(v) => {
                  set('status', v as ApplicationStatus)
                  // Applying starts the follow-up clock; closing the process stops it.
                  if (v === 'applied' && !draft.followUpDate) set('followUpDate', addDays(todayIso(), FOLLOW_UP_DAYS))
                  if (v === 'offer' || v === 'rejected' || v === 'wishlist') set('followUpDate', '')
                }}
              >
                <SelectTrigger className="w-full" aria-label={t('status')}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {APPLICATION_STATUSES.map((s) => (
                    <SelectItem key={s} value={s}>
                      {t(`statuses.${s}`)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="app-date" className="text-xs text-muted-foreground">{t('date')}</Label>
              <DatePicker id="app-date" value={draft.date} onChange={(value) => set('date', value)} />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="app-follow" className="text-xs text-muted-foreground">{t('followUpLabel')}</Label>
            <DatePicker id="app-follow" value={draft.followUpDate} onChange={(value) => set('followUpDate', value)} />
            <p className="text-[11px] text-muted-foreground">{t('followUpHint', { days: FOLLOW_UP_DAYS })}</p>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="app-url" className="text-xs text-muted-foreground">{t('url')}</Label>
            <Input id="app-url" type="url" placeholder="https://" value={draft.url} onChange={(e) => set('url', e.target.value)} />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {docSelect(t('resumeUsed'), draft.resumeId, resumes, (v) => set('resumeId', v))}
            {docSelect(t('letterUsed'), draft.letterId, letters, (v) => set('letterId', v))}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="app-notes" className="text-xs text-muted-foreground">{t('notes')}</Label>
            <Textarea id="app-notes" rows={3} value={draft.notes} onChange={(e) => set('notes', e.target.value)} placeholder={t('notesPlaceholder')} />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              {t('cancel')}
            </Button>
            <Button type="submit" disabled={!canSave}>
              {t('save')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
