import type { TemplateHeaderProps } from '../shared'

export function ModernPhoto({ personalInfo }: TemplateHeaderProps) {
  if (!personalInfo.photo) return null
  return (
    <div className="w-20 h-20 rounded-full overflow-hidden mx-auto mb-4 border-2 border-white/30">
      <img src={personalInfo.photo} alt="" className="w-full h-full object-cover" />
    </div>
  )
}
