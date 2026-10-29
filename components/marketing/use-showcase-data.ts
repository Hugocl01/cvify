'use client'

import { useMemo } from 'react'
import { useLocale } from 'next-intl'
import { generateSampleResume } from '@/lib/sample-resume'
import { generateSampleCoverLetter } from '@/lib/sample-cover-letter'

/**
 * One random sample person for the landing's live template previews, with a cover letter that shares their
 * details. The previews only render after mount, so the randomness never reaches the server HTML.
 */
export function useShowcaseData() {
  const locale = useLocale() as 'es' | 'en'
  return useMemo(() => {
    const resume = generateSampleResume(locale)
    const letter = { ...generateSampleCoverLetter(locale), personalInfo: resume.personalInfo }
    return { resume, letter, locale }
  }, [locale])
}
