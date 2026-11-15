import { fieldFallback, getTypographyStyles } from '../shared'
import type { TemplateHeaderProps } from '../shared'

export function PortfolioHeader({ personalInfo, settings }: TemplateHeaderProps) {
  const primaryColor = settings.primaryColor
  const typo = getTypographyStyles(settings)
  return (
    <div className="mb-6">
      <h1 className="font-bold text-gray-900" style={{ fontSize: typo.fontSize.heading }}>{personalInfo.fullName || fieldFallback(settings.contentLanguage, 'fullName')}</h1>
      <p style={{ color: primaryColor, fontSize: typo.fontSize.subheading }}>{personalInfo.jobTitle || fieldFallback(settings.contentLanguage, 'jobTitle')}</p>
      <div className="flex flex-wrap gap-3 mt-2 text-xs text-gray-500">
        {personalInfo.email && <span>{personalInfo.email}</span>}
        {personalInfo.website && <span>{personalInfo.website.replace(/^https?:\/\//, '')}</span>}
        {personalInfo.location && <span>{personalInfo.location}</span>}
      </div>
    </div>

  )
}
