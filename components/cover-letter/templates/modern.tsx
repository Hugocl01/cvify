import type { CoverLetterPreviewProps } from './shared'
import { getTypographyStyles, fieldFallback, renderLetterBody } from './shared'

export function ModernCoverLetterTemplate({ data, settings }: CoverLetterPreviewProps) {
  const { personalInfo } = data
  const primaryColor = settings.primaryColor
  const typo = getTypographyStyles(settings)

  return (
    <div className="h-full flex bg-white" style={{ fontFamily: typo.fontFamily, lineHeight: typo.lineHeight }}>
      {/* Sidebar — mirrors the CV template's contact block; skills/languages don't apply to a letter */}
      <div className="w-1/3 text-white p-5" style={{ backgroundColor: primaryColor }}>
        {personalInfo.photo && (
          <div className="w-20 h-20 rounded-full overflow-hidden mx-auto mb-4 border-2 border-white/30">
            <img src={personalInfo.photo} alt="" className="w-full h-full object-cover" />
          </div>
        )}
        <div className="space-y-1 text-xs text-white/90">
          {personalInfo.email && <p>{personalInfo.email}</p>}
          {personalInfo.phone && <p>{personalInfo.phone}</p>}
          {personalInfo.location && <p>{personalInfo.location}</p>}
          {personalInfo.website && <p>{personalInfo.website.replace(/^https?:\/\//, '')}</p>}
          {personalInfo.linkedin && <p>{personalInfo.linkedin}</p>}
        </div>
      </div>

      {/* Main content */}
      <div className="flex-1 p-6">
        <h1 className="text-xl font-bold text-gray-900">{personalInfo.fullName || fieldFallback(settings.contentLanguage, 'fullName')}</h1>
        <p className="text-sm mb-4" style={{ color: primaryColor }}>{personalInfo.jobTitle || fieldFallback(settings.contentLanguage, 'jobTitle')}</p>
        {renderLetterBody(data, settings.contentLanguage)}
      </div>
    </div>
  )
}
