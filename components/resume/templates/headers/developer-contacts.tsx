import type { TemplateHeaderProps } from '../shared'

export function DeveloperContacts({ personalInfo }: TemplateHeaderProps) {
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-1 mt-3 text-xs text-gray-500">
      {personalInfo.email && <span>{personalInfo.email}</span>}
      {personalInfo.phone && <span>{personalInfo.phone}</span>}
      {personalInfo.location && <span>{personalInfo.location}</span>}
    </div>
  )
}
