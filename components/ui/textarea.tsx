import * as React from 'react'

import { cn } from '@/lib/utils'
import { useFieldControlId } from '@/components/ui/field'

function Textarea({ className, id, ...props }: React.ComponentProps<'textarea'>) {
  const fieldId = useFieldControlId()
  return (
    <textarea
      id={id ?? fieldId}
      data-slot="textarea"
      className={cn(
        'border-input placeholder:text-muted-foreground/70 focus-visible:border-ring/60 focus-visible:ring-ring/15 aria-invalid:ring-destructive/20 aria-invalid:border-destructive flex field-sizing-content min-h-16 w-full rounded-md border bg-card px-3 py-2 text-base leading-relaxed transition-[color,box-shadow] outline-none focus-visible:ring-2 disabled:cursor-not-allowed disabled:opacity-50 md:text-sm',
        className,
      )}
      {...props}
    />
  )
}

export { Textarea }
