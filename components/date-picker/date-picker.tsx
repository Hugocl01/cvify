'use client'

import { useState } from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { es } from 'react-day-picker/locale'
import { CalendarIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Calendar } from '@/components/ui/calendar'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { useFieldControlId } from '@/components/ui/field'
import { cn } from '@/lib/utils'

/** `day` stores YYYY-MM-DD, `month` stores YYYY-MM: the same strings the native date and month inputs produced. */
type Mode = 'day' | 'month'

const pad = (n: number) => String(n).padStart(2, '0')

function parse(value: string, mode: Mode): Date | undefined {
  const match = (mode === 'day' ? /^(\d{4})-(\d{2})-(\d{2})$/ : /^(\d{4})-(\d{2})$/).exec(value)
  if (!match) return undefined
  const date = new Date(Number(match[1]), Number(match[2]) - 1, mode === 'day' ? Number(match[3]) : 1)
  return Number.isNaN(date.getTime()) ? undefined : date
}

function serialize(date: Date, mode: Mode): string {
  const month = `${date.getFullYear()}-${pad(date.getMonth() + 1)}`
  return mode === 'day' ? `${month}-${pad(date.getDate())}` : month
}

interface DatePickerProps {
  value: string
  onChange: (value: string) => void
  mode?: Mode
  /** Shown when there's no value, e.g. "Actual" for an end date that is still open. */
  placeholder?: string
  invalid?: boolean
  id?: string
  className?: string
}

/**
 * Date field built on the shadcn Calendar in a popover, replacing the browser's native date/month inputs (whose pickers
 * look different in every browser and can't be styled). It reads and writes the same strings, so stored documents are
 * untouched. Month fields have no day grid to speak of: changing the month or year in the header already commits the
 * value, and clicking any day just confirms it and closes.
 */
export function DatePicker({ value, onChange, mode = 'day', placeholder, invalid, id, className }: DatePickerProps) {
  const t = useTranslations('common.datePicker')
  const locale = useLocale()
  const fieldId = useFieldControlId()
  const [open, setOpen] = useState(false)
  const selected = parse(value, mode)

  const formatted = selected
    ? new Intl.DateTimeFormat(locale, mode === 'day' ? { day: 'numeric', month: 'long', year: 'numeric' } : { month: 'long', year: 'numeric' }).format(selected)
    : null
  // "marzo de 2022" -> "Marzo de 2022": only the first letter, which CSS `capitalize` would apply to every word.
  const label = formatted ? formatted.charAt(0).toLocaleUpperCase(locale) + formatted.slice(1) : (placeholder ?? (mode === 'day' ? t('pickDate') : t('pickMonth')))

  const commit = (date: Date) => {
    onChange(serialize(date, mode))
    setOpen(false)
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          id={id ?? fieldId}
          data-date-picker
          type="button"
          variant="outline"
          aria-invalid={invalid || undefined}
          className={cn(
            'h-9 w-full justify-start gap-2 bg-card px-3 text-left text-base font-normal md:text-sm',
            'aria-invalid:border-destructive aria-invalid:ring-destructive/20',
            !selected && 'text-muted-foreground/70',
            className,
          )}
        >
          <CalendarIcon className="size-4 shrink-0 text-muted-foreground" />
          <span className="truncate">{label}</span>
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-auto p-0">
        <Calendar
          mode="single"
          locale={locale === 'es' ? es : undefined}
          selected={selected}
          defaultMonth={selected}
          captionLayout="dropdown"
          startMonth={new Date(1960, 0)}
          endMonth={new Date(new Date().getFullYear() + 10, 11)}
          onSelect={(date) => date && commit(date)}
          onMonthChange={mode === 'month' ? (month) => onChange(serialize(month, mode)) : undefined}
        />
        <div className="flex items-center justify-between border-t px-3 py-2">
          <Button type="button" variant="ghost" size="sm" onClick={() => commit(new Date())}>
            {mode === 'day' ? t('today') : t('thisMonth')}
          </Button>
          {value && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                onChange('')
                setOpen(false)
              }}
            >
              {t('clear')}
            </Button>
          )}
        </div>
      </PopoverContent>
    </Popover>
  )
}
