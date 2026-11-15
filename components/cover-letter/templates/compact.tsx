import type { CoverLetterPreviewProps } from './shared'
import { getTypographyStyles, renderLetterBody } from './shared'
import { CompactHeader } from '@/components/resume/templates/headers/compact'

export function CompactCoverLetterTemplate({ data, settings }: CoverLetterPreviewProps) {
  const { personalInfo } = data
  const typo = getTypographyStyles(settings)

  return (
    <div className="p-5 bg-white h-full text-xs" style={{ fontFamily: typo.fontFamily, lineHeight: typo.lineHeight }}>
      <CompactHeader personalInfo={personalInfo} settings={settings} />
      {renderLetterBody(data, settings.contentLanguage)}
    </div>
  )
}
