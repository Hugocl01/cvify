import type { CoverLetterPreviewProps } from './shared'
import { getTypographyStyles, renderLetterBody } from './shared'
import { LinkedinHeader } from '@/components/resume/templates/headers/linkedin'

export function LinkedInCoverLetterTemplate({ data, settings }: CoverLetterPreviewProps) {
  const { personalInfo } = data
  const typo = getTypographyStyles(settings)

  return (
    <div className="p-8 bg-white h-full" style={{ fontFamily: typo.fontFamily, lineHeight: typo.lineHeight }}>
      <LinkedinHeader personalInfo={personalInfo} settings={settings} />
      {renderLetterBody(data, settings.contentLanguage)}
    </div>
  )
}
