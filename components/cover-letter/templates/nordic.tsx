import type { CoverLetterPreviewProps } from './shared'
import { getTypographyStyles, renderLetterBody } from './shared'
import { NordicHeader } from '@/components/resume/templates/headers/nordic'

export function NordicCoverLetterTemplate({ data, settings }: CoverLetterPreviewProps) {
  const { personalInfo } = data
  const typo = getTypographyStyles(settings)

  return (
    <div className="h-full bg-white px-11 py-12" style={{ fontFamily: typo.fontFamily, lineHeight: typo.lineHeight }}>
      <NordicHeader personalInfo={personalInfo} settings={settings} />
      {renderLetterBody(data, settings.contentLanguage)}
    </div>
  )
}
