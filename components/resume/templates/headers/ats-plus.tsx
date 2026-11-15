import { fieldFallback, getTypographyStyles } from '../shared'
import type { TemplateHeaderProps } from '../shared'

export function AtsPlusHeader({ personalInfo, settings }: TemplateHeaderProps) {
  const primaryColor = settings.primaryColor
  const typo = getTypographyStyles(settings)
  return (
    <div className="mb-4 pb-3" style={{ borderBottom: `2px solid ${primaryColor}` }}>
      <h1 className="font-bold" style={{ fontSize: typo.fontSize.heading, color: primaryColor }}>
        {personalInfo.fullName || fieldFallback(settings.contentLanguage, 'fullName')}
      </h1>
      <p className="text-gray-700" style={{ fontSize: typo.fontSize.subheading }}>{personalInfo.jobTitle || fieldFallback(settings.contentLanguage, 'jobTitle')}</p>
      <p className="text-gray-500 mt-1">
        {[personalInfo.email, personalInfo.phone, personalInfo.location, personalInfo.linkedin]
          .filter(Boolean)
          .join(' | ')}
      </p>
    </div>
  )
}
