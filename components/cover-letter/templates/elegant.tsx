import type { CoverLetterPreviewProps } from './shared'
import { getTypographyStyles, renderLetterBody } from './shared'
import { ElegantHeader } from '@/components/resume/templates/headers/elegant'

export function ElegantCoverLetterTemplate({ data, settings }: CoverLetterPreviewProps) {
  const { personalInfo } = data
  const typo = getTypographyStyles(settings)

  return (
    <div className="p-10 bg-white h-full" style={{ fontFamily: 'Georgia, serif', lineHeight: typo.lineHeight }}>
      <ElegantHeader personalInfo={personalInfo} settings={settings} />
      {renderLetterBody(data, settings.contentLanguage)}
    </div>
  )
}
