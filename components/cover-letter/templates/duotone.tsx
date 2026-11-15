import type { CoverLetterPreviewProps } from './shared'
import { getTypographyStyles, renderLetterBody } from './shared'
import { DuotoneHeader } from '@/components/resume/templates/headers/duotone'

export function DuotoneCoverLetterTemplate({ data, settings }: CoverLetterPreviewProps) {
  const { personalInfo } = data
  const typo = getTypographyStyles(settings)

  return (
    <div className="h-full bg-white" style={{ fontFamily: typo.fontFamily, lineHeight: typo.lineHeight }}>
      <DuotoneHeader personalInfo={personalInfo} settings={settings} />
      <div className="p-7">
        {renderLetterBody(data, settings.contentLanguage)}
      </div>
    </div>
  )
}
