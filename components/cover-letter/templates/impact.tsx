import type { CoverLetterPreviewProps } from './shared'
import { getTypographyStyles, renderContactLinks, fieldFallback, renderLetterBody } from './shared'

export function ImpactCoverLetterTemplate({ data, settings }: CoverLetterPreviewProps) {
  const { personalInfo } = data
  const primaryColor = settings.primaryColor
  const typo = getTypographyStyles(settings)

  return (
    <div className="h-full bg-white" style={{ fontFamily: typo.fontFamily, lineHeight: typo.lineHeight }}>
      <header className="flex items-center justify-between gap-6 px-9 py-8 text-white" style={{ backgroundColor: primaryColor }}>
        <div className="min-w-0">
          <h1 className="text-[30px] font-extrabold leading-none tracking-tight">{personalInfo.fullName || fieldFallback(settings.contentLanguage, 'fullName')}</h1>
          <p className="mt-2 text-sm font-medium opacity-90">{personalInfo.jobTitle || fieldFallback(settings.contentLanguage, 'jobTitle')}</p>
          <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs opacity-90">
            {personalInfo.email && <span>{personalInfo.email}</span>}
            {personalInfo.phone && <span>{personalInfo.phone}</span>}
            {personalInfo.location && <span>{personalInfo.location}</span>}
            {renderContactLinks(personalInfo)}
          </div>
        </div>
        {personalInfo.photo && (
          <img src={personalInfo.photo} alt="" className="size-24 shrink-0 rounded-full border-4 border-white/30 object-cover" />
        )}
      </header>
      <div className="px-9 py-8">{renderLetterBody(data, settings.contentLanguage)}</div>
    </div>
  )
}
