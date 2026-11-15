'use client'

import { useTranslations } from 'next-intl'
import { Textarea } from '@/components/ui/textarea'
import { Field, FieldDescription } from '@/components/ui/field'
import { SUMMARY_RECOMMENDED_MAX } from '@/lib/validation'

interface SummaryFormProps {
  value: string
  onChange: (value: string) => void
}

export function SummaryForm({ value, onChange }: SummaryFormProps) {
  const t = useTranslations('forms.summary')
  const count = value.trim().length
  const overLimit = count > SUMMARY_RECOMMENDED_MAX

  return (
    <Field>
      <Textarea
        aria-label={t('label')}
        placeholder={t('placeholder')}
        rows={4}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
      <FieldDescription className={overLimit ? 'text-warning' : undefined}>
        {t('charCount', { count })}{overLimit ? t('overLimitHint') : ''}
      </FieldDescription>
    </Field>
  )
}
