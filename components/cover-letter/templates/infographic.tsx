import type { CoverLetterPreviewProps } from './shared'
import { getTypographyStyles, fieldFallback, renderLetterBody } from './shared'

export function InfographicCoverLetterTemplate({ data, settings }: CoverLetterPreviewProps) {
  const { personalInfo } = data
  const typo = getTypographyStyles(settings)

  return (
    <div className="p-8 bg-white h-full" style={{ fontFamily: typo.fontFamily, lineHeight: typo.lineHeight }}>
      <div className="mb-6 flex items-start gap-4">
        {personalInfo.photo && (
          <div className="w-14 h-14 rounded-lg overflow-hidden shrink-0">
            <img src={personalInfo.photo} alt="" className="w-full h-full object-cover" />
          </div>
        )}
        <div>
          <h1 className="font-bold text-gray-900 balance" style={{ fontSize: typo.fontSize.heading }}>{personalInfo.fullName || fieldFallback(settings.contentLanguage, 'fullName')}</h1>
          <p className="text-gray-600" style={{ fontSize: typo.fontSize.subheading }}>{personalInfo.jobTitle || fieldFallback(settings.contentLanguage, 'jobTitle')}</p>
          <div className="flex flex-wrap gap-x-3 gap-y-1 mt-1.5 text-xs text-gray-500">
            {personalInfo.email && <span>{personalInfo.email}</span>}
            {personalInfo.phone && <span>{personalInfo.phone}</span>}
            {personalInfo.location && <span>{personalInfo.location}</span>}
          </div>
        </div>
      </div>

      {/* The CV version's skill bars / language-level meters have no letter equivalent
          (there's no such data), so the two-column layout collapses to a single column
          and the header photo/name/title chrome is kept as pure decoration. */}
      {renderLetterBody(data, settings.contentLanguage)}
    </div>
  )
}
