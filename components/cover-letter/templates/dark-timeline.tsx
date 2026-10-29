import type { CoverLetterPreviewProps } from './shared'
import { getTypographyStyles, fieldFallback, renderLetterBody } from './shared'

export function DarkTimelineCoverLetterTemplate({ data, settings }: CoverLetterPreviewProps) {
  const { personalInfo } = data
  const primaryColor = settings.primaryColor
  const typo = getTypographyStyles(settings)

  return (
    <div className="p-8 bg-gray-950 h-full text-gray-300" style={{ fontFamily: typo.fontFamily, lineHeight: typo.lineHeight }}>
      <div className="mb-6">
        <h1 className="text-xl font-bold text-white">{personalInfo.fullName || fieldFallback(settings.contentLanguage, 'fullName')}</h1>
        <p style={{ color: primaryColor }}>{personalInfo.jobTitle || fieldFallback(settings.contentLanguage, 'jobTitle')}</p>
        <div className="flex flex-wrap gap-3 mt-2 text-xs text-gray-500">
          {personalInfo.email && <span>{personalInfo.email}</span>}
          {personalInfo.phone && <span>{personalInfo.phone}</span>}
          {personalInfo.location && <span>{personalInfo.location}</span>}
        </div>
      </div>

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
