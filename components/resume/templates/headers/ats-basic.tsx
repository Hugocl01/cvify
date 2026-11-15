import { fieldFallback, getTypographyStyles } from '../shared'
import type { TemplateHeaderProps } from '../shared'

export function AtsBasicHeader({ personalInfo, settings }: TemplateHeaderProps) {
  const typo = getTypographyStyles(settings)
  return (
    <div className="mb-4">
      <h1 className="font-bold text-black" style={{ fontSize: typo.fontSize.heading }}>
        {personalInfo.fullName || fieldFallback(settings.contentLanguage, 'fullName')}
      </h1>
      <p className="text-black" style={{ fontSize: typo.fontSize.subheading }}>{personalInfo.jobTitle || fieldFallback(settings.contentLanguage, 'jobTitle')}</p>
      <p className="text-black mt-1">
        {[personalInfo.email, personalInfo.phone, personalInfo.location, personalInfo.linkedin]
          .filter(Boolean)
          .join(' | ')}
      </p>
    </div>
  )
}
