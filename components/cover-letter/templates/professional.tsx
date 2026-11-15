import type { CoverLetterPreviewProps } from './shared'
import { getTypographyStyles, renderLetterBody } from './shared'
import { ProfessionalHeader } from '@/components/resume/templates/headers/professional'

export function ProfessionalCoverLetterTemplate({ data, settings }: CoverLetterPreviewProps) {
  const { personalInfo } = data
  const typo = getTypographyStyles(settings)

  return (
    <div className="h-full bg-white" style={{ fontFamily: typo.fontFamily, lineHeight: typo.lineHeight }}>
      <ProfessionalHeader personalInfo={personalInfo} settings={settings} />
      <div className="p-6">
        {renderLetterBody(data, settings.contentLanguage)}
      </div>
    </div>
  )
}
