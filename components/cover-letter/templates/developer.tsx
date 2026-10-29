import type { CoverLetterPreviewProps } from './shared'
import { getTypographyStyles, renderLetterBody } from './shared'

// Terminal-command-flavored labels, kept in this file since they're a stylistic
// flourish specific to this template rather than a generic section heading.
const LABELS = {
  es: { path: '~/carta-presentacion', name: 'tu_nombre', title: 'tu_cargo' },
  en: { path: '~/cover-letter', name: 'your_name', title: 'your_title' },
}

export function DeveloperCoverLetterTemplate({ data, settings }: CoverLetterPreviewProps) {
  const { personalInfo } = data
  const primaryColor = settings.primaryColor
  const typo = getTypographyStyles(settings)
  const labels = LABELS[settings.contentLanguage]

  return (
    <div
      className="p-8 h-full bg-gray-950 text-gray-300"
      style={{ fontFamily: 'ui-monospace, SFMono-Regular, monospace', lineHeight: typo.lineHeight, fontSize: typo.fontSize.base }}
    >
      <div className="mb-6">
        <p className="text-xs text-gray-500">{labels.path}</p>
        <h1 className="font-bold text-gray-50" style={{ fontSize: typo.fontSize.heading }}>
          {personalInfo.fullName || labels.name}
        </h1>
        <p className="mt-1" style={{ color: primaryColor, fontSize: typo.fontSize.subheading }}>{personalInfo.jobTitle || labels.title}</p>
        <div className="flex flex-wrap gap-x-4 gap-y-1 mt-3 text-xs text-gray-500">
          {personalInfo.email && <span>{personalInfo.email}</span>}
          {personalInfo.phone && <span>{personalInfo.phone}</span>}
          {personalInfo.location && <span>{personalInfo.location}</span>}
        </div>
      </div>
      {renderLetterBody(data, settings.contentLanguage, { dark: true })}
    </div>
  )
}
