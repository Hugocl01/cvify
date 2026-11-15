import type { CoverLetterPreviewProps } from './shared'
import { getTypographyStyles, renderLetterBody } from './shared'
import { SwissHeader } from '@/components/resume/templates/headers/swiss'

export function SwissCoverLetterTemplate({ data, settings }: CoverLetterPreviewProps) {
  const { personalInfo } = data
  const typo = getTypographyStyles(settings)

  return (
    <div className="p-9 bg-white h-full" style={{ fontFamily: typo.fontFamily, lineHeight: typo.lineHeight, fontSize: typo.fontSize.base }}>
      <SwissHeader personalInfo={personalInfo} settings={settings} />
      {renderLetterBody(data, settings.contentLanguage)}
    </div>
  )
}
