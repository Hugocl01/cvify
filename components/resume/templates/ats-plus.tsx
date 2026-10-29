import type { ResumePreviewProps, SectionType } from './shared'
import { formatDate, getTypographyStyles, heading, renderCustomSections, renderOrderedSections, renderSummary, fieldFallback} from './shared'

export function ATSPlusTemplate({ data, settings }: ResumePreviewProps) {
  const { personalInfo, summary, customSections, experiences, education, skills, languages, certifications, projects, sectionOrder } = data
  const primaryColor = settings.primaryColor
  const typo = getTypographyStyles(settings)

  const sectionHeader = (title: string) => (
    <h2 className="text-xs font-bold uppercase tracking-wide text-gray-900 mb-2">{title}</h2>
  )

  const renderSection = (section: SectionType) => {
    switch (section) {
      case 'experience':
        if (experiences.length === 0) return null
        return (
          <div key={section} className="mb-4">
            {sectionHeader(heading(settings.contentLanguage, 'experience'))}
            <div className="space-y-3">
              {experiences.map((exp) => (
                <div key={exp.id}>
                  <p className="font-bold text-gray-900">{exp.position || fieldFallback(settings.contentLanguage, 'role')} - {exp.company || fieldFallback(settings.contentLanguage, 'company')}</p>
                  <p className="text-gray-500">{formatDate(exp.startDate, settings.contentLanguage)} - {exp.endDate ? formatDate(exp.endDate, settings.contentLanguage) : fieldFallback(settings.contentLanguage, 'present')}</p>
                  {exp.description && <p className="text-gray-700 mt-1 whitespace-pre-line">{exp.description}</p>}
                </div>
              ))}
            </div>
          </div>
        )
      case 'education':
        if (education.length === 0) return null
        return (
          <div key={section} className="mb-4">
            {sectionHeader(heading(settings.contentLanguage, 'education'))}
            <div className="space-y-2">
              {education.map((edu) => (
                <div key={edu.id}>
                  <p className="font-bold text-gray-900">{edu.degree || fieldFallback(settings.contentLanguage, 'degree')} - {edu.institution || fieldFallback(settings.contentLanguage, 'institution')}</p>
                  <p className="text-gray-500">{formatDate(edu.startDate, settings.contentLanguage)} - {edu.endDate ? formatDate(edu.endDate, settings.contentLanguage) : fieldFallback(settings.contentLanguage, 'present')}</p>
                </div>
              ))}
            </div>
          </div>
        )
      case 'skills':
        if (skills.length === 0) return null
        return (
          <div key={section} className="mb-4">
            {sectionHeader(heading(settings.contentLanguage, 'skills'))}
            <p className="text-gray-700">{skills.join(', ')}</p>
          </div>
        )
      case 'languages':
        if (languages.length === 0) return null
        return (
          <div key={section} className="mb-4">
            {sectionHeader(heading(settings.contentLanguage, 'languages'))}
            <p className="text-gray-700">{languages.map((l) => `${l.name} (${l.level})`).join(', ')}</p>
          </div>
        )
      case 'certifications':
        if (certifications.length === 0) return null
        return (
          <div key={section} className="mb-4">
            {sectionHeader(heading(settings.contentLanguage, 'certifications'))}
            <div className="space-y-1">
              {certifications.map((cert) => (
                <p key={cert.id} className="text-gray-700">
                  {cert.name} - {cert.issuer}{cert.date && `, ${formatDate(cert.date, settings.contentLanguage)}`}
                </p>
              ))}
            </div>
          </div>
        )
      case 'projects':
        if (projects.length === 0) return null
        return (
          <div key={section} className="mb-4">
            {sectionHeader(heading(settings.contentLanguage, 'projects'))}
            <div className="space-y-2">
              {projects.map((proj) => (
                <div key={proj.id}>
                  <p className="font-bold text-gray-900">{proj.name}</p>
                  {proj.description && <p className="text-gray-700 whitespace-pre-line">{proj.description}</p>}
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
    <div
      className="p-8 bg-white h-full"
      style={{ fontFamily: typo.fontFamily, lineHeight: typo.lineHeight, fontSize: typo.fontSize.base }}
    >
      <div className="mb-4 pb-3" style={{ borderBottom: `2px solid ${primaryColor}` }}>
        <h1 className="font-bold" style={{ fontSize: typo.fontSize.heading, color: primaryColor }}>
          {personalInfo.fullName || fieldFallback(settings.contentLanguage, 'fullName')}
        </h1>
        <p className="text-gray-700" style={{ fontSize: typo.fontSize.subheading }}>{personalInfo.jobTitle || fieldFallback(settings.contentLanguage, 'jobTitle')}</p>
        <p className="text-gray-500 mt-1">
          {[personalInfo.email, personalInfo.phone, personalInfo.location, personalInfo.linkedin]
            .filter(Boolean)
            .join(' | ')}
        </p>
      </div>
      {renderSummary(summary)}
      {renderOrderedSections(sectionOrder, renderSection, () => renderCustomSections(customSections, { contentLanguage: settings.contentLanguage }))}
    </div>
  )
}
