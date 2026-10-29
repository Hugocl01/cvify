'use client'

import { useEffect } from 'react'
import { useTranslations } from 'next-intl'
import { Button } from '@/components/ui/button'
import { StatusScreen } from '@/components/marketing/status-screen'

/**
 * Route-level error boundary (Next.js App Router convention). Catches anything
 * that throws during render and wasn't already handled by a more specific
 * boundary (see ErrorBoundary around the resume preview), so a bug never
 * blanks the page to a raw stack trace.
 */
export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const t = useTranslations('common')

  useEffect(() => {
    console.error('Unhandled route error:', error)
  }, [error])

  return (
    <StatusScreen variant="error" title={t('genericErrorTitle')} body={t('genericErrorBody')}>
      <Button onClick={reset} className="rounded-full px-5">{t('retry')}</Button>
    </StatusScreen>
  )
}
