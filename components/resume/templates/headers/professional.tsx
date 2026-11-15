import { fieldFallback } from '../shared'
import type { TemplateHeaderProps } from '../shared'

export function ProfessionalHeader({ personalInfo, settings }: TemplateHeaderProps) {
  const primaryColor = settings.primaryColor
  return (
    <div className="p-6 text-white" style={{ backgroundColor: primaryColor }}>
      <div className="flex items-center gap-4">
        {personalInfo.photo && (
          <div className="w-14 h-14 rounded overflow-hidden border-2 border-white/30 shrink-0">
            <img src={personalInfo.photo} alt="" className="w-full h-full object-cover" />
          </div>
        )}
        <div>
          <h1 className="text-xl font-bold">{personalInfo.fullName || fieldFallback(settings.contentLanguage, 'fullName')}</h1>
          <p className="text-sm opacity-90">{personalInfo.jobTitle || fieldFallback(settings.contentLanguage, 'jobTitle')}</p>
        </div>
      </div>
      <div className="flex flex-wrap gap-4 mt-3 text-xs opacity-80">
        {personalInfo.email && <span>{personalInfo.email}</span>}
        {personalInfo.phone && <span>{personalInfo.phone}</span>}
        {personalInfo.location && <span>{personalInfo.location}</span>}
      </div>
    </div>
  )
}
