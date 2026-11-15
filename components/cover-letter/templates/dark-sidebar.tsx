import type { CoverLetterPreviewProps } from './shared'
import { getTypographyStyles, fieldFallback, renderLetterBody } from './shared'
import { DarkSidebarPhoto } from '@/components/resume/templates/headers/dark-sidebar-photo'

export function DarkSidebarCoverLetterTemplate({ data, settings }: CoverLetterPreviewProps) {
  const { personalInfo } = data
  const primaryColor = settings.primaryColor
  const typo = getTypographyStyles(settings)

  return (
    <div className="h-full flex bg-white" style={{ fontFamily: typo.fontFamily, lineHeight: typo.lineHeight }}>
      {/* Sidebar — mirrors the CV template's contact block; skills/languages/certifications don't apply to a letter */}
      <div className="w-1/3 bg-gray-900 text-white p-5">
        <DarkSidebarPhoto personalInfo={personalInfo} settings={settings} />
        <div className="space-y-1 text-xs text-gray-300">
          {personalInfo.email && <p>{personalInfo.email}</p>}
          {personalInfo.phone && <p>{personalInfo.phone}</p>}
          {personalInfo.location && <p>{personalInfo.location}</p>}
        </div>
      </div>

      <div className="flex-1 p-6">
        <h1 className="text-xl font-bold text-gray-900">{personalInfo.fullName || fieldFallback(settings.contentLanguage, 'fullName')}</h1>
        <p className="text-sm mb-4" style={{ color: primaryColor }}>{personalInfo.jobTitle || fieldFallback(settings.contentLanguage, 'jobTitle')}</p>
        {renderLetterBody(data, settings.contentLanguage)}
      </div>
    </div>
  )
}
