import type { CoverLetterPreviewProps } from './shared'
import { getTypographyStyles, renderLetterBody } from './shared'
import { ImpactHeader } from '@/components/resume/templates/headers/impact'

export function ImpactCoverLetterTemplate({ data, settings }: CoverLetterPreviewProps) {
  const { personalInfo } = data
  const typo = getTypographyStyles(settings)

  return (
    <div className="h-full bg-white" style={{ fontFamily: typo.fontFamily, lineHeight: typo.lineHeight }}>
      <ImpactHeader personalInfo={personalInfo} settings={settings} />
      <div className="px-9 py-8">{renderLetterBody(data, settings.contentLanguage)}</div>
    </div>
  )
}
