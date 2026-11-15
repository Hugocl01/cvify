import type { CoverLetterPreviewProps } from './shared'
import { getTypographyStyles, renderLetterBody } from './shared'
import { DarkTimelineHeader } from '@/components/resume/templates/headers/dark-timeline'

export function DarkTimelineCoverLetterTemplate({ data, settings }: CoverLetterPreviewProps) {
  const { personalInfo } = data
  const primaryColor = settings.primaryColor
  const typo = getTypographyStyles(settings)

  return (
    <div className="p-8 bg-gray-950 h-full text-gray-300" style={{ fontFamily: typo.fontFamily, lineHeight: typo.lineHeight }}>
      <DarkTimelineHeader personalInfo={personalInfo} settings={settings} />
      {/* No dated entries exist for a letter, so the timeline rail is kept as a single
          node marking the letter's date, leading into the body — a decorative echo of
          the CV template's dotted-rail motif rather than a literal port of it. */}
      <div className="relative pl-6">
        <div className="absolute left-2 top-0 bottom-0 w-0.5" style={{ backgroundColor: primaryColor + '40' }} />
        <div className="absolute left-0 top-1 w-4 h-4 rounded-full border-2 bg-gray-950" style={{ borderColor: primaryColor }} />
        {renderLetterBody(data, settings.contentLanguage, { dark: true })}
      </div>
    </div>
  )
}
