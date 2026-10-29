import type { CoverLetterPreviewProps } from './shared'
import { getTypographyStyles, fieldFallback, renderLetterBody } from './shared'

export function ClassicCoverLetterTemplate({ data, settings }: CoverLetterPreviewProps) {
  const { personalInfo } = data
  const primaryColor = settings.primaryColor
  const typo = getTypographyStyles(settings)

  return (
    <div className="p-8 bg-white h-full" style={{ fontFamily: typo.fontFamily, lineHeight: typo.lineHeight }}>
      <div className="text-center mb-6 pb-4 border-b-2" style={{ borderColor: primaryColor }}>
        <h1 className="text-2xl font-bold text-gray-900">{personalInfo.fullName || fieldFallback(settings.contentLanguage, 'fullName')}</h1>
        <p className="text-sm text-gray-600 mt-1">{personalInfo.jobTitle || fieldFallback(settings.contentLanguage, 'jobTitle')}</p>
        <div className="flex justify-center flex-wrap gap-4 mt-2 text-xs text-gray-500">
          {personalInfo.email && <span>{personalInfo.email}</span>}
          {personalInfo.phone && <span>{personalInfo.phone}</span>}
          {personalInfo.location && <span>{personalInfo.location}</span>}
        </div>
      </div>
      {renderLetterBody(data, settings.contentLanguage)}
    </div>
  )
}
