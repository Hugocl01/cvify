'use client'

import { useTranslations } from 'next-intl'
import { Input } from '@/components/ui/input'
import { FieldGroup, Field, FieldLabel } from '@/components/ui/field'

interface ClosingFormProps {
  closing: string
  signatureName: string
  onUpdateClosing: (value: string) => void
  onUpdateSignatureName: (value: string) => void
}

export function ClosingForm({ closing, signatureName, onUpdateClosing, onUpdateSignatureName }: ClosingFormProps) {
  const t = useTranslations('coverLetter.closing')

  return (
    <FieldGroup className="gap-5">
      <Field>
        <FieldLabel>{t('label')}</FieldLabel>
        <Input placeholder={t('placeholder')} value={closing} onChange={(e) => onUpdateClosing(e.target.value)} />
      </Field>
      <Field>
        <FieldLabel>{t('signatureLabel')}</FieldLabel>
        <Input
          placeholder={t('signaturePlaceholder')}
          value={signatureName}
          onChange={(e) => onUpdateSignatureName(e.target.value)}
        />
      </Field>
    </FieldGroup>
  )
}
