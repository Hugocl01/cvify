'use client'

import { useTranslations } from 'next-intl'
import { Input } from '@/components/ui/input'
import { FieldGroup, Field, FieldLabel } from '@/components/ui/field'
import type { CoverLetterRecipient } from '@/types/cover-letter'
import { DatePicker } from '@/components/date-picker/date-picker'

interface RecipientFormProps {
  recipient: CoverLetterRecipient
  date: string
  subject: string
  onUpdateRecipient: (field: keyof CoverLetterRecipient, value: string) => void
  onUpdateDate: (value: string) => void
  onUpdateSubject: (value: string) => void
}

export function RecipientForm({ recipient, date, subject, onUpdateRecipient, onUpdateDate, onUpdateSubject }: RecipientFormProps) {
  const t = useTranslations('coverLetter.recipient')

  return (
    <FieldGroup className="gap-5">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        <Field>
          <FieldLabel>{t('companyNameLabel')}</FieldLabel>
          <Input
            placeholder={t('companyNamePlaceholder')}
            value={recipient.companyName}
            onChange={(e) => onUpdateRecipient('companyName', e.target.value)}
          />
        </Field>
        <Field>
          <FieldLabel>{t('hiringManagerLabel')}</FieldLabel>
          <Input
            placeholder={t('hiringManagerPlaceholder')}
            value={recipient.hiringManagerName}
            onChange={(e) => onUpdateRecipient('hiringManagerName', e.target.value)}
          />
        </Field>
      </div>

      <Field>
        <FieldLabel>{t('roleLabel')}</FieldLabel>
        <Input
          placeholder={t('rolePlaceholder')}
          value={recipient.role}
          onChange={(e) => onUpdateRecipient('role', e.target.value)}
        />
      </Field>

      <Field>
        <FieldLabel>{t('addressLabel')}</FieldLabel>
        <Input
          placeholder={t('addressPlaceholder')}
          value={recipient.address}
          onChange={(e) => onUpdateRecipient('address', e.target.value)}
        />
      </Field>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        <Field>
          <FieldLabel>{t('dateLabel')}</FieldLabel>
          <DatePicker value={date} onChange={onUpdateDate} />
        </Field>
        <Field>
          <FieldLabel>{t('subjectLabel')}</FieldLabel>
          <Input
            placeholder={t('subjectPlaceholder')}
            value={subject}
            onChange={(e) => onUpdateSubject(e.target.value)}
          />
        </Field>
      </div>
    </FieldGroup>
  )
}
