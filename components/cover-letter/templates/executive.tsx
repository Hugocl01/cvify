import type { CoverLetterPreviewProps } from './shared'
import { getTypographyStyles, renderLetterBody } from './shared'
import { ExecutiveHeader } from '@/components/resume/templates/headers/executive'

export function ExecutiveCoverLetterTemplate({ data, settings }: CoverLetterPreviewProps) {
  const { personalInfo } = data
  const primaryColor = settings.primaryColor
  const typo = getTypographyStyles(settings)

  return (
    <div className="h-full bg-white" style={{ fontFamily: typo.fontFamily, lineHeight: typo.lineHeight }}>
      {/* Top accent bar */}
      <div className="h-2" style={{ backgroundColor: primaryColor }} />

      <div className="p-6">
        <ExecutiveHeader personalInfo={personalInfo} settings={settings} />
        {renderLetterBody(data, settings.contentLanguage)}
      </div>
    </div>
  )
}
