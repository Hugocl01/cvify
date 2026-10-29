import type { ResumePreviewProps, SectionType } from './shared'
import { formatDate, getTypographyStyles, heading, renderCertifications, renderProjects, renderContactLinks, renderCustomSections, renderOrderedSections, renderSummary, fieldFallback} from './shared'

export function MinimalTemplate({ data, settings }: ResumePreviewProps) {
  const { personalInfo, summary, customSections, experiences, education, skills, languages, certifications, projects, sectionOrder } = data
  const primaryColor = settings.primaryColor
  const typo = getTypographyStyles(settings)

  const renderSection = (section: SectionType) => {
    switch (section) {
      case 'experience':
        if (experiences.length === 0) return null
        return (
          <div key={section} className="mb-6">
            <h2 className="text-xs font-medium uppercase tracking-widest text-gray-500 mb-4">{heading(settings.contentLanguage, 'experience')}</h2>
            <div className="space-y-5">
              {experiences.map((exp) => (
                <div key={exp.id}>
                  <div className="flex justify-between items-baseline mb-0.5">
                    <h3 className="font-medium text-sm text-gray-900">{exp.position}</h3>
                    <span className="text-xs text-gray-500">{formatDate(exp.startDate, settings.contentLanguage)} — {exp.endDate ? formatDate(exp.endDate, settings.contentLanguage) : fieldFallback(settings.contentLanguage, 'present')}</span>
                  </div>
                  <p className="text-sm" style={{ color: primaryColor }}>{exp.company}</p>
                  {exp.description && <p className="text-xs text-gray-500 mt-2 leading-relaxed whitespace-pre-line">{exp.description}</p>}
                </div>
              ))}
            </div>
          </div>
        )
      case 'education':
        if (education.length === 0) return null
        return (
          <div key={section} className="mb-6">
            <h2 className="text-xs font-medium uppercase tracking-widest text-gray-500 mb-4">{heading(settings.contentLanguage, 'education')}</h2>
            <div className="space-y-4">
              {education.map((edu) => (
                <div key={edu.id}>
                  <div className="flex justify-between items-baseline mb-0.5">
                    <h3 className="font-medium text-sm text-gray-900">{edu.degree}</h3>
                    <span className="text-xs text-gray-500">{formatDate(edu.startDate, settings.contentLanguage)} — {edu.endDate ? formatDate(edu.endDate, settings.contentLanguage) : fieldFallback(settings.contentLanguage, 'present')}</span>
                  </div>
                  <p className="text-sm" style={{ color: primaryColor }}>{edu.institution}</p>
                </div>
              ))}
            </div>
          </div>
        )
      case 'skills':
        if (skills.length === 0) return null
        return (
          <div key={section} className="mb-6">
            <h2 className="text-xs font-medium uppercase tracking-widest text-gray-500 mb-3">{heading(settings.contentLanguage, 'skills')}</h2>
            <p className="text-sm text-gray-600">{skills.join(' · ')}</p>
          </div>
        )
      case 'languages':
        if (languages.length === 0) return null
        return (
          <div key={section} className="mb-6">
            <h2 className="text-xs font-medium uppercase tracking-widest text-gray-500 mb-3">{heading(settings.contentLanguage, 'languages')}</h2>
            <p className="text-sm text-gray-600">{languages.map(l => `${l.name} (${l.level})`).join(' · ')}</p>
          </div>
        )
      case 'certifications':
        if (certifications.length === 0) return null
        return (
          <div key={section} className="mb-6">
            <h2 className="text-xs font-medium uppercase tracking-widest text-gray-500 mb-3">{heading(settings.contentLanguage, 'certifications')}</h2>
            {renderCertifications(certifications, primaryColor, settings.contentLanguage)}
          </div>
        )
      case 'projects':
        if (projects.length === 0) return null
        return (
          <div key={section} className="mb-6">
            <h2 className="text-xs font-medium uppercase tracking-widest text-gray-500 mb-3">{heading(settings.contentLanguage, 'projects')}</h2>
            {renderProjects(projects, primaryColor)}
          </div>
        )
      default:
        return null
    }
  }

  return (
    <div className="p-10 bg-white h-full" style={{ fontFamily: typo.fontFamily, lineHeight: typo.lineHeight }}>
      <div className="mb-8">
        <h1 className="text-2xl font-light tracking-wide text-gray-900 mb-1">{personalInfo.fullName || fieldFallback(settings.contentLanguage, 'fullName')}</h1>
        <p className="text-sm tracking-wider uppercase" style={{ color: primaryColor }}>{personalInfo.jobTitle || fieldFallback(settings.contentLanguage, 'jobTitle')}</p>
        <div className="flex flex-wrap gap-4 mt-3 text-xs text-gray-500">
          {personalInfo.email && <span>{personalInfo.email}</span>}
          {personalInfo.phone && <span>{personalInfo.phone}</span>}
          {personalInfo.location && <span>{personalInfo.location}</span>}
          {renderContactLinks(personalInfo)}
        </div>
      </div>
      {renderSummary(summary)}
      {renderOrderedSections(sectionOrder, renderSection, () => renderCustomSections(customSections, { contentLanguage: settings.contentLanguage }))}
    </div>
  )
}
