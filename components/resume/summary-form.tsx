'use client'

import { Textarea } from '@/components/ui/textarea'
import { Field, FieldDescription } from '@/components/ui/field'

interface SummaryFormProps {
  value: string
  onChange: (value: string) => void
}

const RECOMMENDED_MAX = 400

export function SummaryForm({ value, onChange }: SummaryFormProps) {
  const count = value.trim().length
  const overLimit = count > RECOMMENDED_MAX

  return (
    <Field>
      <Textarea
        placeholder="2-4 frases sobre quién sos profesionalmente, tu experiencia y en qué te especializás. Va arriba de todo en el CV."
        rows={4}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
      <FieldDescription className={overLimit ? 'text-amber-600 dark:text-amber-500' : undefined}>
        {count} caracteres{overLimit ? ' — quedaría más prolijo bajo 400' : ''}
      </FieldDescription>
    </Field>
  )
}
