import { fieldFallback } from '../shared'
import type { TemplateHeaderProps } from '../shared'

export function CompactHeader({ personalInfo, settings }: TemplateHeaderProps) {
  const primaryColor = settings.primaryColor
  return (
    <div className="flex items-start justify-between mb-4 pb-3 border-b" style={{ borderColor: primaryColor }}>
      <div className="flex items-center gap-3">
        {personalInfo.photo && (
          <div className="w-12 h-12 rounded overflow-hidden shrink-0">
            <img src={personalInfo.photo} alt="" className="w-full h-full object-cover" />
          </div>
        )}
        <div>
          <h1 className="text-base font-bold text-gray-900">{personalInfo.fullName || fieldFallback(settings.contentLanguage, 'fullName')}</h1>
          <p className="text-sm" style={{ color: primaryColor }}>{personalInfo.jobTitle || fieldFallback(settings.contentLanguage, 'jobTitle')}</p>
        </div>
      </div>
      <div className="text-right text-gray-500 space-y-0.5">
        {personalInfo.email && <div>{personalInfo.email}</div>}
        {personalInfo.phone && <div>{personalInfo.phone}</div>}
        {personalInfo.location && <div>{personalInfo.location}</div>}
      </div>
    </div>

  )
}
