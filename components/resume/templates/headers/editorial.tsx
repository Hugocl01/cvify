import type { TemplateHeaderProps } from '../shared'

export function EditorialHeader({ personalInfo }: TemplateHeaderProps) {
  return (
    <div className="text-xs text-gray-500 space-y-1.5">
      {personalInfo.email && <p>{personalInfo.email}</p>}
      {personalInfo.phone && <p>{personalInfo.phone}</p>}
      {personalInfo.location && <p>{personalInfo.location}</p>}
      {personalInfo.website && <p>{personalInfo.website.replace(/^https?:\/\//, '')}</p>}
      {personalInfo.linkedin && <p>{personalInfo.linkedin.replace(/^https?:\/\//, '')}</p>}
    </div>
  )
}
