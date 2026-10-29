import type { ResumePreviewProps, SectionType } from './shared'
import { formatDate, getTypographyStyles, renderCertifications, renderProjects, renderCustomSections, renderOrderedSections, renderSummary } from './shared'

// Terminal-command-flavored labels, kept in this file since they're a stylistic
// flourish specific to this template rather than a generic section heading.
const COMMANDS = {
  es: { experience: 'experiencia --all', education: 'educacion --all', skills: 'skills --list', languages: 'idiomas --list', certifications: 'certificaciones --list', projects: 'proyectos --list', role: 'cargo', company: 'empresa', degree: 'titulo', institution: 'institucion', path: '~/curriculum', name: 'tu_nombre', title: 'tu_cargo' },
  en: { experience: 'experience --all', education: 'education --all', skills: 'skills --list', languages: 'languages --list', certifications: 'certifications --list', projects: 'projects --list', role: 'role', company: 'company', degree: 'degree', institution: 'institution', path: '~/resume', name: 'your_name', title: 'your_title' },
}

export function DeveloperTemplate({ data, settings }: ResumePreviewProps) {
  const { personalInfo, summary, customSections, experiences, education, skills, languages, certifications, projects, sectionOrder } = data
  const primaryColor = settings.primaryColor
  const typo = getTypographyStyles(settings)
  const cmd = COMMANDS[settings.contentLanguage]

  const promptHeader = (label: string) => (
    <h2 className="text-xs mb-3 flex items-center gap-2">
      <span style={{ color: primaryColor }}>$</span>
      <span className="text-gray-300">{label}</span>
    </h2>
  )

  const renderSection = (section: SectionType) => {
    switch (section) {
      case 'experience':
        if (experiences.length === 0) return null
        return (
          <div key={section} className="mb-6">
            {promptHeader(cmd.experience)}
            <div className="space-y-4">
              {experiences.map((exp) => (
                <div key={exp.id} className="pl-4 border-l" style={{ borderColor: primaryColor + '50' }}>
                  <div className="flex justify-between items-baseline gap-3">
                    <h3 className="text-sm text-gray-100">{exp.position || cmd.role}</h3>
                    <span className="text-[11px] text-gray-500 shrink-0">
                      {formatDate(exp.startDate, settings.contentLanguage)}..{exp.endDate ? formatDate(exp.endDate, settings.contentLanguage) : 'HEAD'}
                    </span>
                  </div>
                  <p className="text-xs" style={{ color: primaryColor }}>{exp.company || cmd.company}</p>
                  {exp.description && <p className="text-xs text-gray-400 mt-1.5 leading-relaxed whitespace-pre-line">{'// '}{exp.description}</p>}
                </div>
              ))}
            </div>
          </div>
        )
      case 'education':
        if (education.length === 0) return null
        return (
          <div key={section} className="mb-6">
            {promptHeader(cmd.education)}
            <div className="space-y-2">
              {education.map((edu) => (
                <div key={edu.id} className="flex justify-between items-baseline gap-3 pl-4">
                  <div>
                    <span className="text-sm text-gray-100">{edu.degree || cmd.degree}</span>
                    <span className="text-xs text-gray-500"> · {edu.institution || cmd.institution}</span>
                  </div>
                  <span className="text-[11px] text-gray-500 shrink-0">{formatDate(edu.endDate, settings.contentLanguage) || formatDate(edu.startDate, settings.contentLanguage)}</span>
                </div>
              ))}
            </div>
          </div>
        )
      case 'skills':
        if (skills.length === 0) return null
        return (
          <div key={section} className="mb-6">
            {promptHeader(cmd.skills)}
            <div className="flex flex-wrap gap-2 pl-4">
              {skills.map((skill) => (
                <span key={skill} className="px-2 py-0.5 text-xs rounded-sm border" style={{ borderColor: primaryColor + '60', color: primaryColor }}>
                  {skill}
                </span>
              ))}
            </div>
          </div>
        )
      case 'languages':
        if (languages.length === 0) return null
        return (
          <div key={section} className="mb-6 pl-4">
            {promptHeader(cmd.languages)}
            <div className="space-y-1">
              {languages.map((lang) => (
                <p key={lang.id} className="text-xs text-gray-300">{lang.name}: <span style={{ color: primaryColor }}>{lang.level}</span></p>
              ))}
            </div>
          </div>
        )
      case 'certifications':
        if (certifications.length === 0) return null
        return (
          <div key={section} className="mb-6 pl-4">
            {promptHeader(cmd.certifications)}
            {renderCertifications(certifications, primaryColor, settings.contentLanguage)}
          </div>
        )
      case 'projects':
        if (projects.length === 0) return null
        return (
          <div key={section} className="mb-6 pl-4">
            {promptHeader(cmd.projects)}
            {renderProjects(projects, primaryColor)}
          </div>
        )
      default:
        return null
    }
  }

  return (
    <div
      className="p-8 h-full bg-gray-950 text-gray-300"
      style={{ fontFamily: 'ui-monospace, SFMono-Regular, monospace', lineHeight: typo.lineHeight, fontSize: typo.fontSize.base }}
    >
      <div className="mb-6">
        <p className="text-xs text-gray-500">{cmd.path}</p>
        <h1 className="font-bold text-gray-50" style={{ fontSize: typo.fontSize.heading }}>
          {personalInfo.fullName || cmd.name}
        </h1>
        <p className="mt-1" style={{ color: primaryColor, fontSize: typo.fontSize.subheading }}>{personalInfo.jobTitle || cmd.title}</p>
        <div className="flex flex-wrap gap-x-4 gap-y-1 mt-3 text-xs text-gray-500">
          {personalInfo.email && <span>{personalInfo.email}</span>}
          {personalInfo.phone && <span>{personalInfo.phone}</span>}
          {personalInfo.location && <span>{personalInfo.location}</span>}
        </div>
      </div>
      {renderSummary(summary)}
      {renderOrderedSections(sectionOrder, renderSection, () => renderCustomSections(customSections, { contentLanguage: settings.contentLanguage }))}
    </div>
  )
}
