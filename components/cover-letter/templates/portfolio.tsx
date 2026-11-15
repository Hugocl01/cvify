import type { CoverLetterPreviewProps } from './shared'
import { getTypographyStyles, renderLetterBody } from './shared'
import { PortfolioHeader } from '@/components/resume/templates/headers/portfolio'

export function PortfolioCoverLetterTemplate({ data, settings }: CoverLetterPreviewProps) {
  const { personalInfo } = data
  const typo = getTypographyStyles(settings)

  return (
    <div className="p-8 bg-white h-full" style={{ fontFamily: typo.fontFamily, lineHeight: typo.lineHeight }}>
      <PortfolioHeader personalInfo={personalInfo} settings={settings} />
      {/* The CV version's project grid has no letter equivalent (there's no project
          data on a cover letter), so it's dropped entirely — header + letter body only. */}
      {renderLetterBody(data, settings.contentLanguage)}
    </div>
  )
}
