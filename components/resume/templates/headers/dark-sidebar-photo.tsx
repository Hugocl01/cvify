import type { TemplateHeaderProps } from '../shared'

export function DarkSidebarPhoto({ personalInfo, settings }: TemplateHeaderProps) {
  if (!personalInfo.photo) return null
  return (
    <div className="w-20 h-20 rounded-full overflow-hidden mx-auto mb-4 border-2" style={{ borderColor: settings.primaryColor }}>
      <img src={personalInfo.photo} alt="" className="w-full h-full object-cover" />
    </div>
  )
}
