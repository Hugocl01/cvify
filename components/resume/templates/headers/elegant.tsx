import { fieldFallback } from '../shared'
import type { TemplateHeaderProps } from '../shared'

export function ElegantHeader({ personalInfo, settings }: TemplateHeaderProps) {
  const primaryColor = settings.primaryColor
  return (
    <div className="text-center mb-8">
      <h1 className="text-3xl font-normal tracking-wide text-gray-900 mb-2">{personalInfo.fullName || fieldFallback(settings.contentLanguage, 'fullName')}</h1>
      <div className="flex justify-center items-center gap-2 mb-3">
        <div className="h-px w-12 bg-gray-300" />
        <p className="text-sm tracking-widest uppercase" style={{ color: primaryColor }}>{personalInfo.jobTitle || fieldFallback(settings.contentLanguage, 'jobTitle')}</p>
        <div className="h-px w-12 bg-gray-300" />
      </div>
      <div className="flex justify-center flex-wrap gap-4 text-xs text-gray-500 italic">
        {personalInfo.email && <span>{personalInfo.email}</span>}
        {personalInfo.phone && <span>{personalInfo.phone}</span>}
        {personalInfo.location && <span>{personalInfo.location}</span>}
      </div>
    </div>
  )
}
