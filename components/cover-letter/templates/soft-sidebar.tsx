import type { CoverLetterPreviewProps } from './shared'
import { getTypographyStyles, renderContactLinks, fieldFallback, renderLetterBody } from './shared'

export function SoftSidebarCoverLetterTemplate({ data, settings }: CoverLetterPreviewProps) {
  const { personalInfo } = data
  const primaryColor = settings.primaryColor
  const typo = getTypographyStyles(settings)

  return (
    <div className="flex h-full bg-white" style={{ fontFamily: typo.fontFamily, lineHeight: typo.lineHeight }}>
      <aside className="w-[32%] shrink-0 px-6 py-9" style={{ backgroundColor: `${primaryColor}12` }}>
        {personalInfo.photo && (
          <img src={personalInfo.photo} alt="" className="mx-auto mb-5 size-28 rounded-full object-cover" />
        )}
        <div className="space-y-1.5 break-words text-xs text-gray-700">
          {personalInfo.email && <p>{personalInfo.email}</p>}
          {personalInfo.phone && <p>{personalInfo.phone}</p>}
          {personalInfo.location && <p>{personalInfo.location}</p>}
          <div className="space-y-1.5">{renderContactLinks(personalInfo)}</div>
        </div>
      </aside>
      <div className="flex-1 px-8 py-9">
        <h1 className="text-[28px] font-bold leading-tight text-gray-900">{personalInfo.fullName || fieldFallback(settings.contentLanguage, 'fullName')}</h1>
        <p className="mb-7 mt-1 text-sm font-medium" style={{ color: primaryColor }}>{personalInfo.jobTitle || fieldFallback(settings.contentLanguage, 'jobTitle')}</p>
        {renderLetterBody(data, settings.contentLanguage)}
      </div>
    </div>
  )
}
