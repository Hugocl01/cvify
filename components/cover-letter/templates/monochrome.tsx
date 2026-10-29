import type { CoverLetterPreviewProps } from './shared'
import { getTypographyStyles, fieldFallback, renderLetterBody } from './shared'

export function MonochromeCoverLetterTemplate({ data, settings }: CoverLetterPreviewProps) {
  const { personalInfo } = data
  const typo = getTypographyStyles(settings)

  return (
    <div className="p-10 bg-white h-full" style={{ fontFamily: typo.fontFamily, lineHeight: typo.lineHeight, fontSize: typo.fontSize.base }}>
      <div className="text-center mb-6 pb-4 border-b border-gray-300">
        <h1 className="font-semibold text-gray-900" style={{ fontSize: typo.fontSize.heading }}>
          {personalInfo.fullName || fieldFallback(settings.contentLanguage, 'fullName')}
        </h1>
        <p className="text-gray-500 uppercase tracking-[0.2em] mt-1" style={{ fontSize: typo.fontSize.subheading }}>
          {personalInfo.jobTitle || fieldFallback(settings.contentLanguage, 'jobTitle')}
        </p>
        <p className="text-gray-500 mt-2">
          {[personalInfo.email, personalInfo.phone, personalInfo.location].filter(Boolean).join('   ·   ')}
        </p>
      </div>
      {renderLetterBody(data, settings.contentLanguage)}
    </div>
  )
}
