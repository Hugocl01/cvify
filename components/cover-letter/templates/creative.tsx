import type { CoverLetterPreviewProps } from './shared'
import { getTypographyStyles, fieldFallback, renderLetterBody } from './shared'

export function CreativeCoverLetterTemplate({ data, settings }: CoverLetterPreviewProps) {
  const { personalInfo } = data
  const primaryColor = settings.primaryColor
  const typo = getTypographyStyles(settings)

  return (
    <div className="h-full bg-white overflow-hidden" style={{ fontFamily: typo.fontFamily, lineHeight: typo.lineHeight }}>
      {/* Decorative header */}
      <div className="relative h-24" style={{ backgroundColor: primaryColor }}>
        <div className="absolute -bottom-6 left-6">
          {personalInfo.photo ? (
            <div className="w-20 h-20 rounded-lg overflow-hidden border-4 border-white shadow-lg">
              <img src={personalInfo.photo} alt="" className="w-full h-full object-cover" />
            </div>
          ) : (
            <div className="w-20 h-20 rounded-lg bg-white border-4 border-white shadow-lg flex items-center justify-center text-2xl font-bold" style={{ color: primaryColor }}>
              {personalInfo.fullName?.charAt(0) || 'CV'}
            </div>
          )}
        </div>
      </div>

      <div className="pt-10 px-6 pb-6">
        <div className="mb-4">
          <h1 className="text-xl font-bold text-gray-900">{personalInfo.fullName || fieldFallback(settings.contentLanguage, 'fullName')}</h1>
          <p className="text-sm" style={{ color: primaryColor }}>{personalInfo.jobTitle || fieldFallback(settings.contentLanguage, 'jobTitle')}</p>
          <div className="flex flex-wrap gap-3 mt-2 text-xs text-gray-500">
            {personalInfo.email && <span>{personalInfo.email}</span>}
            {personalInfo.phone && <span>{personalInfo.phone}</span>}
            {personalInfo.location && <span>{personalInfo.location}</span>}
          </div>
        </div>

        {renderLetterBody(data, settings.contentLanguage)}
      </div>
    </div>
  )
}
