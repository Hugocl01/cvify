import type { CoverLetterPreviewProps } from './shared'
import { getTypographyStyles, fieldFallback, renderLetterBody } from './shared'

export function ExecutiveCoverLetterTemplate({ data, settings }: CoverLetterPreviewProps) {
  const { personalInfo } = data
  const primaryColor = settings.primaryColor
  const typo = getTypographyStyles(settings)

  return (
    <div className="h-full bg-white" style={{ fontFamily: typo.fontFamily, lineHeight: typo.lineHeight }}>
      {/* Top accent bar */}
      <div className="h-2" style={{ backgroundColor: primaryColor }} />

      <div className="p-6">
        <div className="flex items-start gap-4 mb-5">
          {personalInfo.photo && (
            <div className="w-16 h-16 rounded overflow-hidden shrink-0">
              <img src={personalInfo.photo} alt="" className="w-full h-full object-cover" />
            </div>
          )}
          <div className="flex-1">
            <h1 className="text-xl font-bold text-gray-900">{personalInfo.fullName || fieldFallback(settings.contentLanguage, 'fullName')}</h1>
            <p className="text-sm" style={{ color: primaryColor }}>{personalInfo.jobTitle || fieldFallback(settings.contentLanguage, 'jobTitle')}</p>
            <div className="flex flex-wrap gap-3 mt-1 text-xs text-gray-500">
              {personalInfo.email && <span>{personalInfo.email}</span>}
              {personalInfo.phone && <span>{personalInfo.phone}</span>}
              {personalInfo.location && <span>{personalInfo.location}</span>}
            </div>
          </div>
        </div>

        {renderLetterBody(data, settings.contentLanguage)}
      </div>
    </div>
  )
}
