'use client'

import { useTranslations } from 'next-intl'
import { Input } from '@/components/ui/input'
import { Field } from '@/components/ui/field'

interface GreetingFormProps {
  value: string
  onChange: (value: string) => void
}

export function GreetingForm({ value, onChange }: GreetingFormProps) {
  const t = useTranslations('coverLetter.greeting')
  return (
    <Field>
      <Input aria-label={t('label')} placeholder={t('placeholder')} value={value} onChange={(e) => onChange(e.target.value)} />
    </Field>
  )
}
