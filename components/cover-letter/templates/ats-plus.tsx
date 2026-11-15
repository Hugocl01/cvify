import type { CoverLetterPreviewProps } from './shared'
import { getTypographyStyles, renderLetterBody } from './shared'
import { AtsPlusHeader } from '@/components/resume/templates/headers/ats-plus'

export function ATSPlusCoverLetterTemplate({ data, settings }: CoverLetterPreviewProps) {
  const { personalInfo } = data
  const typo = getTypographyStyles(settings)

  return (
    <div
      className="p-8 bg-white h-full"
      style={{ fontFamily: typo.fontFamily, lineHeight: typo.lineHeight, fontSize: typo.fontSize.base }}
    >
      <AtsPlusHeader personalInfo={personalInfo} settings={settings} />
      {renderLetterBody(data, settings.contentLanguage)}
    </div>
  )
}
