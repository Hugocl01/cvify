import { fieldFallback, renderContactLinks } from '../shared'
import type { TemplateHeaderProps } from '../shared'

export function CardsHeader({ personalInfo, settings }: TemplateHeaderProps) {
  const primaryColor = settings.primaryColor
  return (
    <header className="mb-3.5 flex items-center gap-5 rounded-2xl p-6 text-white" style={{ backgroundColor: primaryColor }}>
      {personalInfo.photo && (
        <img src={personalInfo.photo} alt="" className="size-20 shrink-0 rounded-2xl object-cover" />
      )}
      <div className="min-w-0">
        <h1 className="text-2xl font-bold leading-tight">{personalInfo.fullName || fieldFallback(settings.contentLanguage, 'fullName')}</h1>
        <p className="text-sm opacity-90">{personalInfo.jobTitle || fieldFallback(settings.contentLanguage, 'jobTitle')}</p>
        <div className="mt-2 flex flex-wrap gap-x-3 gap-y-0.5 text-xs opacity-90">
          {personalInfo.email && <span>{personalInfo.email}</span>}
          {personalInfo.phone && <span>{personalInfo.phone}</span>}
          {personalInfo.location && <span>{personalInfo.location}</span>}
          {renderContactLinks(personalInfo)}
        </div>
      </div>
    </header>
  )
}
