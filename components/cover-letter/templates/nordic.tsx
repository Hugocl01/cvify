import type { CoverLetterPreviewProps } from './shared'
import { getTypographyStyles, renderContactLinks, fieldFallback, renderLetterBody } from './shared'

export function NordicCoverLetterTemplate({ data, settings }: CoverLetterPreviewProps) {
  const { personalInfo } = data
  const primaryColor = settings.primaryColor
  const typo = getTypographyStyles(settings)

  return (
    <div className="h-full bg-white px-11 py-12" style={{ fontFamily: typo.fontFamily, lineHeight: typo.lineHeight }}>
      <header className="mb-9">
        <h1 className="text-[32px] font-light leading-tight tracking-tight text-gray-900">{personalInfo.fullName || fieldFallback(settings.contentLanguage, 'fullName')}</h1>
        <div className="my-3 h-0.5 w-10" style={{ backgroundColor: primaryColor }} />
        <p className="text-sm text-gray-600">{personalInfo.jobTitle || fieldFallback(settings.contentLanguage, 'jobTitle')}</p>
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-gray-500">
          {personalInfo.email && <span>{personalInfo.email}</span>}
          {personalInfo.phone && <span>{personalInfo.phone}</span>}
          {personalInfo.location && <span>{personalInfo.location}</span>}
          {renderContactLinks(personalInfo)}
        </div>
      </header>
      {renderLetterBody(data, settings.contentLanguage)}
    </div>
  )
}
