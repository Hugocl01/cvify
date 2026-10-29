import type { CoverLetterPreviewProps } from './shared'
import { getTypographyStyles, fieldFallback, renderLetterBody } from './shared'

export function SwissCoverLetterTemplate({ data, settings }: CoverLetterPreviewProps) {
  const { personalInfo } = data
  const primaryColor = settings.primaryColor
  const typo = getTypographyStyles(settings)

  return (
    <div className="p-9 bg-white h-full" style={{ fontFamily: typo.fontFamily, lineHeight: typo.lineHeight, fontSize: typo.fontSize.base }}>
      <div className="grid grid-cols-[1fr_auto] items-end gap-4">
        <h1 className="font-bold text-gray-900 uppercase tracking-tight" style={{ fontSize: typo.fontSize.heading }}>
          {personalInfo.fullName || fieldFallback(settings.contentLanguage, 'fullName')}
        </h1>
        <div className="text-right text-gray-500">
          {personalInfo.email && <p>{personalInfo.email}</p>}
          {personalInfo.phone && <p>{personalInfo.phone}</p>}
        </div>
      </div>
      <p className="text-gray-600 mb-3" style={{ fontSize: typo.fontSize.subheading }}>{personalInfo.jobTitle || fieldFallback(settings.contentLanguage, 'jobTitle')}</p>
      <div className="h-1 w-full mb-6" style={{ backgroundColor: primaryColor }} />
      {renderLetterBody(data, settings.contentLanguage)}
    </div>
  )
}
