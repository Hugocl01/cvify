import type { CoverLetterPreviewProps } from './shared'
import { getTypographyStyles, fieldFallback, renderLetterBody } from './shared'
import { CreativeHeader } from '@/components/resume/templates/headers/creative'

export function CreativeCoverLetterTemplate({ data, settings }: CoverLetterPreviewProps) {
  const { personalInfo } = data
  const primaryColor = settings.primaryColor
  const typo = getTypographyStyles(settings)

  return (
    <div className="h-full bg-white overflow-hidden" style={{ fontFamily: typo.fontFamily, lineHeight: typo.lineHeight }}>
      {/* Decorative header */}
      <CreativeHeader personalInfo={personalInfo} settings={settings} />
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
