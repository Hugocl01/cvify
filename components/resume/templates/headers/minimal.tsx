import { fieldFallback, renderContactLinks } from '../shared'
import type { TemplateHeaderProps } from '../shared'

export function MinimalHeader({ personalInfo, settings }: TemplateHeaderProps) {
  const primaryColor = settings.primaryColor
  return (
    <div className="mb-8">
      <h1 className="text-2xl font-light tracking-wide text-gray-900 mb-1">{personalInfo.fullName || fieldFallback(settings.contentLanguage, 'fullName')}</h1>
      <p className="text-sm tracking-wider uppercase" style={{ color: primaryColor }}>{personalInfo.jobTitle || fieldFallback(settings.contentLanguage, 'jobTitle')}</p>
      <div className="flex flex-wrap gap-4 mt-3 text-xs text-gray-500">
        {personalInfo.email && <span>{personalInfo.email}</span>}
        {personalInfo.phone && <span>{personalInfo.phone}</span>}
        {personalInfo.location && <span>{personalInfo.location}</span>}
        {renderContactLinks(personalInfo)}
      </div>
    </div>
  )
}
