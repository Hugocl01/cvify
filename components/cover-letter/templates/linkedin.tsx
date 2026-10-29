import type { CoverLetterPreviewProps } from './shared'
import { getTypographyStyles, fieldFallback, renderContactLinks, renderLetterBody } from './shared'

export function LinkedInCoverLetterTemplate({ data, settings }: CoverLetterPreviewProps) {
  const { personalInfo } = data
  const primaryColor = settings.primaryColor
  const typo = getTypographyStyles(settings)

  return (
    <div className="p-8 bg-white h-full" style={{ fontFamily: typo.fontFamily, lineHeight: typo.lineHeight }}>
      <div className="mb-6">
        <div className="flex items-start gap-4">
          {personalInfo.photo && (
            <div className="w-16 h-16 rounded-full overflow-hidden shrink-0 border border-gray-200">
              <img src={personalInfo.photo} alt="" className="w-full h-full object-cover" />
            </div>
          )}
          <div className="flex-1">
            <h1 className="font-bold text-gray-900" style={{ fontSize: typo.fontSize.heading }}>
              {personalInfo.fullName || fieldFallback(settings.contentLanguage, 'fullName')}
            </h1>
            <p className="text-gray-600 mt-0.5" style={{ fontSize: typo.fontSize.subheading }}>
              {personalInfo.jobTitle || fieldFallback(settings.contentLanguage, 'jobTitle')}
            </p>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-2 text-xs text-gray-500">
              {personalInfo.location && <span>{personalInfo.location}</span>}
              {personalInfo.email && <span>{personalInfo.email}</span>}
              {personalInfo.phone && <span>{personalInfo.phone}</span>}
              {renderContactLinks(personalInfo)}
            </div>
          </div>
        </div>
        <div className="mt-4 h-0.5 w-full" style={{ backgroundColor: primaryColor }} />
      </div>

      {renderLetterBody(data, settings.contentLanguage)}
    </div>
  )
}
