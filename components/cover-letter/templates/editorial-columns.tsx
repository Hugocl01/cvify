import type { CoverLetterPreviewProps } from './shared'
import { getTypographyStyles, fieldFallback, renderLetterBody } from './shared'

export function EditorialColumnsCoverLetterTemplate({ data, settings }: CoverLetterPreviewProps) {
  const { personalInfo } = data
  const primaryColor = settings.primaryColor
  const typo = getTypographyStyles(settings)

  return (
    <div className="p-8 bg-white h-full" style={{ fontFamily: typo.fontFamily, lineHeight: typo.lineHeight, fontSize: typo.fontSize.base }}>
      <div className="text-center mb-6 pb-4 border-b-2" style={{ borderColor: primaryColor }}>
        <h1 className="font-bold text-gray-900" style={{ fontSize: typo.fontSize.heading }}>{personalInfo.fullName || fieldFallback(settings.contentLanguage, 'fullName')}</h1>
        <p className="text-gray-600 mt-1" style={{ fontSize: typo.fontSize.subheading }}>{personalInfo.jobTitle || fieldFallback(settings.contentLanguage, 'jobTitle')}</p>
        <p className="text-gray-500 mt-2">
          {[personalInfo.email, personalInfo.phone, personalInfo.location].filter(Boolean).join('  ·  ')}
        </p>
      </div>
      <div className="columns-2 gap-8">{renderLetterBody(data, settings.contentLanguage)}</div>
    </div>
  )
}
