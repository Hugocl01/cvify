import type { ReactNode } from 'react'
import type { SectionType } from '@/types/resume'
import type { ResumePreviewProps } from './shared'
import { formatDate, heading, fieldFallback, renderCertifications, renderLanguages, renderProjects } from './shared'

/**
 * A look for the single-column templates that share one section layout and differ in how a section is
 * framed. A template supplies how to draw a section heading and wrapper; this draws the content.
 */
export interface SectionTheme {
  /** Wraps one section: `title` is the translated heading, `children` its content. */
  section: (key: string, title: string, children: ReactNode) => ReactNode
  /** Spacing between items inside a section. */
  itemGap?: string
  /** Colour of the secondary line (company, school) — usually the accent. */
  accent: string
}

export function renderThemedSection(
  section: SectionType,
  { data, settings }: ResumePreviewProps,
  theme: SectionTheme,
  /** Sections handled elsewhere (e.g. a sidebar) are skipped here. */
  skip: readonly SectionType[] = [],
): ReactNode {
  if (skip.includes(section)) return null
  const lang = settings.contentLanguage
  const gap = theme.itemGap ?? 'space-y-4'
  const range = (start: string, end: string) =>
    `${formatDate(start, lang)} – ${end ? formatDate(end, lang) : fieldFallback(lang, 'present')}`

  switch (section) {
    case 'experience':
      if (data.experiences.length === 0) return null
      return theme.section(
        section,
        heading(lang, 'experience'),
        <div className={gap}>
          {data.experiences.map((exp) => (
            <div key={exp.id}>
              <div className="flex items-baseline justify-between gap-3">
                <h3 className="text-sm font-semibold text-gray-900">{exp.position || fieldFallback(lang, 'role')}</h3>
                <span className="shrink-0 text-xs text-gray-500">{range(exp.startDate, exp.endDate)}</span>
              </div>
              <p className="text-xs font-medium" style={{ color: theme.accent }}>{exp.company || fieldFallback(lang, 'company')}</p>
              {exp.description && <p className="mt-1.5 whitespace-pre-line text-xs leading-relaxed text-gray-600">{exp.description}</p>}
            </div>
          ))}
        </div>,
      )
    case 'education':
      if (data.education.length === 0) return null
      return theme.section(
        section,
        heading(lang, 'education'),
        <div className={gap}>
          {data.education.map((edu) => (
            <div key={edu.id}>
              <div className="flex items-baseline justify-between gap-3">
                <h3 className="text-sm font-semibold text-gray-900">{edu.degree || fieldFallback(lang, 'degree')}</h3>
                <span className="shrink-0 text-xs text-gray-500">{range(edu.startDate, edu.endDate)}</span>
              </div>
              <p className="text-xs font-medium" style={{ color: theme.accent }}>{edu.institution || fieldFallback(lang, 'institution')}</p>
              {edu.description && <p className="mt-1 whitespace-pre-line text-xs leading-relaxed text-gray-600">{edu.description}</p>}
            </div>
          ))}
        </div>,
      )
    case 'skills':
      if (data.skills.length === 0) return null
      return theme.section(
        section,
        heading(lang, 'skills'),
        <div className="flex flex-wrap gap-1.5">
          {data.skills.map((skill) => (
            <span key={skill} className="rounded-full px-2.5 py-0.5 text-xs" style={{ backgroundColor: `${theme.accent}14`, color: theme.accent }}>
              {skill}
            </span>
          ))}
        </div>,
      )
    case 'languages':
      if (data.languages.length === 0) return null
      return theme.section(section, heading(lang, 'languages'), renderLanguages(data.languages, theme.accent))
    case 'certifications':
      if (data.certifications.length === 0) return null
      return theme.section(section, heading(lang, 'certifications'), renderCertifications(data.certifications, theme.accent, lang))
    case 'projects':
      if (data.projects.length === 0) return null
      return theme.section(section, heading(lang, 'projects'), renderProjects(data.projects, theme.accent))
    default:
      return null
  }
}
