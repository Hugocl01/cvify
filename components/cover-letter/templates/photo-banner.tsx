import type { CoverLetterPreviewProps } from './shared'
import { getTypographyStyles, renderLetterBody } from './shared'
import { PhotoBannerHeader } from '@/components/resume/templates/headers/photo-banner'

export function PhotoBannerCoverLetterTemplate({ data, settings }: CoverLetterPreviewProps) {
  const { personalInfo } = data
  const typo = getTypographyStyles(settings)

  return (
    <div className="bg-white h-full" style={{ fontFamily: typo.fontFamily, lineHeight: typo.lineHeight }}>
      <PhotoBannerHeader personalInfo={personalInfo} settings={settings} />
      <div className="p-6">
        <div className="flex flex-wrap gap-3 mb-5 text-xs text-gray-500">
          {personalInfo.email && <span>{personalInfo.email}</span>}
          {personalInfo.phone && <span>{personalInfo.phone}</span>}
          {personalInfo.location && <span>{personalInfo.location}</span>}
        </div>
        {renderLetterBody(data, settings.contentLanguage)}
      </div>
    </div>
  )
}
