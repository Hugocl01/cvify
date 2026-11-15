import type { TemplateHeaderProps } from '../shared'

export function CreativeHeader({ personalInfo, settings }: TemplateHeaderProps) {
  const primaryColor = settings.primaryColor
  return (
    <div className="relative h-24" style={{ backgroundColor: primaryColor }}>
      <div className="absolute -bottom-6 left-6">
        {personalInfo.photo ? (
          <div className="w-20 h-20 rounded-lg overflow-hidden border-4 border-white shadow-lg">
            <img src={personalInfo.photo} alt="" className="w-full h-full object-cover" />
          </div>
        ) : (
          <div className="w-20 h-20 rounded-lg bg-white border-4 border-white shadow-lg flex items-center justify-center text-2xl font-bold" style={{ color: primaryColor }}>
            {personalInfo.fullName?.charAt(0) || 'CV'}
          </div>
        )}
      </div>
    </div>
  )
}
