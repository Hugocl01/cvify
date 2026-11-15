import type { CoverLetterPreviewProps } from './shared'
import { getTypographyStyles, renderLetterBody } from './shared'
import { CardsHeader } from '@/components/resume/templates/headers/cards'

export function CardsCoverLetterTemplate({ data, settings }: CoverLetterPreviewProps) {
  const { personalInfo } = data
  const typo = getTypographyStyles(settings)

  return (
    <div className="h-full bg-stone-100 p-7" style={{ fontFamily: typo.fontFamily, lineHeight: typo.lineHeight }}>
      <CardsHeader personalInfo={personalInfo} settings={settings} />
      <div className="rounded-2xl bg-white p-7">{renderLetterBody(data, settings.contentLanguage)}</div>
    </div>
  )
}
