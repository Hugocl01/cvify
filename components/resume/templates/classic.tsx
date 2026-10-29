import type { ResumePreviewProps, SectionType } from './shared'
import { formatDate, getTypographyStyles, heading, renderLanguages, renderCertifications, renderProjects, renderCustomSections, renderOrderedSections, renderSummary, fieldFallback} from './shared'

export function ClassicTemplate({ data, settings }: ResumePreviewProps) {
  const { personalInfo, summary, customSections, experiences, education, skills, languages, certifications, projects, sectionOrder } = data
  const primaryColor = settings.primaryColor
  const typo = getTypographyStyles(settings)

  const renderSection = (section: SectionType) => {
    switch (section) {
      case 'experience':
        if (experiences.length === 0) return null
        return (
          <div key={section} className="mb-5">
            {/* Kept as "Experiencia Profesional" / "Professional Experience" rather than the shared heading() helper, to preserve this template's stylistic variant */}
            <h2 className="text-sm font-bold text-gray-900 mb-3 border-b pb-1">{settings.contentLanguage === 'en' ? 'Professional Experience' : 'Experiencia Profesional'}</h2>
            <div className="space-y-3 text-xs">
              {experiences.map((exp) => (
                <div key={exp.id}>
                  <div className="flex justify-between items-baseline">
                    <h3 className="font-semibold text-gray-900">{exp.position}</h3>
                    <span className="text-gray-500">{formatDate(exp.startDate, settings.contentLanguage)} - {exp.endDate ? formatDate(exp.endDate, settings.contentLanguage) : fieldFallback(settings.contentLanguage, 'present')}</span>
                  </div>
                  <p className="text-gray-600 italic">{exp.company}</p>
                  {exp.description && <p className="text-gray-500 mt-1 leading-relaxed whitespace-pre-line">{exp.description}</p>}
                </div>
              ))}
            </div>
          </div>
        )
      case 'education':
        if (education.length === 0) return null
        return (
          <div key={section} className="mb-5">
            <h2 className="text-sm font-bold text-gray-900 mb-3 border-b pb-1">{heading(settings.contentLanguage, 'education')}</h2>
            <div className="space-y-2 text-xs">
              {education.map((edu) => (
                <div key={edu.id}>
                  <div className="flex justify-between items-baseline">
                    <h3 className="font-semibold text-gray-900">{edu.degree}</h3>
                    <span className="text-gray-500">{formatDate(edu.endDate, settings.contentLanguage) || formatDate(edu.startDate, settings.contentLanguage)}</span>
                  </div>
                  <p className="text-gray-600 italic">{edu.institution}</p>
                </div>
              ))}
            </div>
          </div>
        )
      case 'skills':
        if (skills.length === 0) return null
        return (
          <div key={section} className="mb-5">
            <h2 className="text-sm font-bold text-gray-900 mb-3 border-b pb-1">{heading(settings.contentLanguage, 'skills')}</h2>
            <p className="text-xs text-gray-600">{skills.join(', ')}</p>
          </div>
        )
      case 'languages':
        if (languages.length === 0) return null
        return (
          <div key={section} className="mb-5">
            <h2 className="text-sm font-bold text-gray-900 mb-3 border-b pb-1">{heading(settings.contentLanguage, 'languages')}</h2>
            {renderLanguages(languages, primaryColor, 'list')}
          </div>
        )
      case 'certifications':
        if (certifications.length === 0) return null
        return (
          <div key={section} className="mb-5">
            <h2 className="text-sm font-bold text-gray-900 mb-3 border-b pb-1">{heading(settings.contentLanguage, 'certifications')}</h2>
            {renderCertifications(certifications, primaryColor, settings.contentLanguage)}
          </div>
        )
      case 'projects':
        if (projects.length === 0) return null
        return (
          <div key={section} className="mb-5">
            <h2 className="text-sm font-bold text-gray-900 mb-3 border-b pb-1">{heading(settings.contentLanguage, 'projects')}</h2>
            {renderProjects(projects, primaryColor)}
          </div>
        )
      default:
        return null
    }
  }

  return (
    <div className="p-8 bg-white h-full" style={{ fontFamily: typo.fontFamily, lineHeight: typo.lineHeight }}>
      <div className="text-center mb-6 pb-4 border-b-2" style={{ borderColor: primaryColor }}>
        <h1 className="text-2xl font-bold text-gray-900">{personalInfo.fullName || fieldFallback(settings.contentLanguage, 'fullName')}</h1>
        <p className="text-sm text-gray-600 mt-1">{personalInfo.jobTitle || fieldFallback(settings.contentLanguage, 'jobTitle')}</p>
        <div className="flex justify-center flex-wrap gap-4 mt-2 text-xs text-gray-500">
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
