import { fieldFallback } from '../shared'
import type { TemplateHeaderProps } from '../shared'

export function ClassicHeader({ personalInfo, settings }: TemplateHeaderProps) {
  const primaryColor = settings.primaryColor
  return (
    <div className="text-center mb-6 pb-4 border-b-2" style={{ borderColor: primaryColor }}>
      <h1 className="text-2xl font-bold text-gray-900">{personalInfo.fullName || fieldFallback(settings.contentLanguage, 'fullName')}</h1>
      <p className="text-sm text-gray-600 mt-1">{personalInfo.jobTitle || fieldFallback(settings.contentLanguage, 'jobTitle')}</p>
      <div className="flex justify-center flex-wrap gap-4 mt-2 text-xs text-gray-500">
        {personalInfo.email && <span>{personalInfo.email}</span>}
        {personalInfo.phone && <span>{personalInfo.phone}</span>}
        {personalInfo.location && <span>{personalInfo.location}</span>}
      </div>
    </div>
  )
}
