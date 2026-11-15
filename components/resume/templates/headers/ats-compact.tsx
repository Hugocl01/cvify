import { fieldFallback, getTypographyStyles } from '../shared'
import type { TemplateHeaderProps } from '../shared'

export function AtsCompactHeader({ personalInfo, settings }: TemplateHeaderProps) {
  const typo = getTypographyStyles(settings)
  return (
    <div className="mb-3">
      <h1 className="font-bold text-gray-900" style={{ fontSize: typo.fontSize.heading }}>
        {personalInfo.fullName || fieldFallback(settings.contentLanguage, 'fullName')}
      </h1>
      <p className="text-gray-600">
        {personalInfo.jobTitle || fieldFallback(settings.contentLanguage, 'jobTitle')} — {[personalInfo.email, personalInfo.phone, personalInfo.location].filter(Boolean).join(' | ')}
      </p>
    </div>
  )
}
