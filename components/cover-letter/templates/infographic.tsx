import type { CoverLetterPreviewProps } from './shared'
import { getTypographyStyles, renderLetterBody } from './shared'
import { InfographicHeader } from '@/components/resume/templates/headers/infographic'

export function InfographicCoverLetterTemplate({ data, settings }: CoverLetterPreviewProps) {
  const { personalInfo } = data
  const typo = getTypographyStyles(settings)

  return (
    <div className="p-8 bg-white h-full" style={{ fontFamily: typo.fontFamily, lineHeight: typo.lineHeight }}>
      <InfographicHeader personalInfo={personalInfo} settings={settings} />
      {/* The CV version's skill bars / language-level meters have no letter equivalent
          (there's no such data), so the two-column layout collapses to a single column
          and the header photo/name/title chrome is kept as pure decoration. */}
      {renderLetterBody(data, settings.contentLanguage)}
    </div>
  )
}
