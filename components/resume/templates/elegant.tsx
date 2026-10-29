import type { ResumePreviewProps, SectionType } from './shared'
import { formatDate, getTypographyStyles, heading, renderCustomSections, renderOrderedSections, renderSummary, fieldFallback} from './shared'

export function ElegantTemplate({ data, settings }: ResumePreviewProps) {
  const { personalInfo, summary, customSections, experiences, education, skills, languages, certifications, projects, sectionOrder } = data
  const primaryColor = settings.primaryColor
  const typo = getTypographyStyles(settings)

  const renderSection = (section: SectionType) => {
    switch (section) {
      case 'experience':
        if (experiences.length === 0) return null
        return (
          <div key={section} className="mb-6">
            <h2 className="text-center text-xs uppercase tracking-[0.3em] text-gray-500 mb-4">{heading(settings.contentLanguage, 'experience')}</h2>
            <div className="space-y-4">
              {experiences.map((exp) => (
                <div key={exp.id} className="text-center">
                  <h3 className="font-semibold text-sm text-gray-900">{exp.position}</h3>
                  <p className="text-sm italic" style={{ color: primaryColor }}>{exp.company}</p>
                  <p className="text-xs text-gray-500 mt-0.5">{formatDate(exp.startDate, settings.contentLanguage)} — {exp.endDate ? formatDate(exp.endDate, settings.contentLanguage) : fieldFallback(settings.contentLanguage, 'present')}</p>
                  {exp.description && <p className="text-xs text-gray-500 mt-2 max-w-md mx-auto leading-relaxed whitespace-pre-line">{exp.description}</p>}
                </div>
              ))}
            </div>
          </div>
        )
      case 'education':
        if (education.length === 0) return null
        return (
          <div key={section} className="mb-6">
            <h2 className="text-center text-xs uppercase tracking-[0.3em] text-gray-500 mb-4">{heading(settings.contentLanguage, 'education')}</h2>
            <div className="space-y-3 text-center">
              {education.map((edu) => (
                <div key={edu.id}>
                  <h3 className="font-semibold text-sm text-gray-900">{edu.degree}</h3>
                  <p className="text-sm italic" style={{ color: primaryColor }}>{edu.institution}</p>
                  <p className="text-xs text-gray-500">{formatDate(edu.endDate, settings.contentLanguage) || formatDate(edu.startDate, settings.contentLanguage)}</p>
                </div>
              ))}
            </div>
          </div>
        )
      case 'skills':
        if (skills.length === 0) return null
        return (
          <div key={section} className="mb-6 text-center">
            <h2 className="text-xs uppercase tracking-[0.3em] text-gray-500 mb-3">{heading(settings.contentLanguage, 'skills')}</h2>
            <p className="text-sm text-gray-600 italic">{skills.join(' • ')}</p>
          </div>
        )
      case 'languages':
        if (languages.length === 0) return null
        return (
          <div key={section} className="mb-6 text-center">
            <h2 className="text-xs uppercase tracking-[0.3em] text-gray-500 mb-3">{heading(settings.contentLanguage, 'languages')}</h2>
            <p className="text-sm text-gray-600 italic">{languages.map(l => `${l.name} (${l.level})`).join(' • ')}</p>
          </div>
        )
      case 'certifications':
        if (certifications.length === 0) return null
        return (
          <div key={section} className="mb-6 text-center">
            <h2 className="text-xs uppercase tracking-[0.3em] text-gray-500 mb-3">{heading(settings.contentLanguage, 'certifications')}</h2>
            <div className="space-y-2">
              {certifications.map((cert) => (
                <p key={cert.id} className="text-sm text-gray-600 italic">{cert.name} — {cert.issuer}</p>
              ))}
            </div>
          </div>
        )
      case 'projects':
        if (projects.length === 0) return null
        return (
          <div key={section} className="mb-6 text-center">
            <h2 className="text-xs uppercase tracking-[0.3em] text-gray-500 mb-3">{heading(settings.contentLanguage, 'projects')}</h2>
            <div className="space-y-3">
              {projects.map((proj) => (
                <div key={proj.id}>
                  <p className="font-semibold text-sm text-gray-900">{proj.name}</p>
                  {proj.description && <p className="text-xs text-gray-500 italic mt-1 whitespace-pre-line">{proj.description}</p>}
                </div>
              ))}
            </div>
          </div>
        )
      default:
        return null
    }
  }

  return (
    <div className="p-10 bg-white h-full" style={{ fontFamily: 'Georgia, serif', lineHeight: typo.lineHeight }}>
      <div className="text-center mb-8">
        <h1 className="text-3xl font-normal tracking-wide text-gray-900 mb-2">{personalInfo.fullName || fieldFallback(settings.contentLanguage, 'fullName')}</h1>
        <div className="flex justify-center items-center gap-2 mb-3">
          <div className="h-px w-12 bg-gray-300" />
          <p className="text-sm tracking-widest uppercase" style={{ color: primaryColor }}>{personalInfo.jobTitle || fieldFallback(settings.contentLanguage, 'jobTitle')}</p>
          <div className="h-px w-12 bg-gray-300" />
        </div>
        <div className="flex justify-center flex-wrap gap-4 text-xs text-gray-500 italic">
          {personalInfo.email && <span>{personalInfo.email}</span>}
          {personalInfo.phone && <span>{personalInfo.phone}</span>}
          {personalInfo.location && <span>{personalInfo.location}</span>}
        </div>
      </div>
      {renderSummary(summary, { center: true })}
      {renderOrderedSections(sectionOrder, renderSection, () => renderCustomSections(customSections, { center: true, contentLanguage: settings.contentLanguage }))}
    </div>
  )
}
