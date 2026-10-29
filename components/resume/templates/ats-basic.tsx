import type { ResumePreviewProps, SectionType } from './shared'
import { formatDate, getTypographyStyles, heading, renderCustomSections, renderOrderedSections, renderSummary, fieldFallback} from './shared'

export function ATSBasicTemplate({ data, settings }: ResumePreviewProps) {
  const { personalInfo, summary, customSections, experiences, education, skills, languages, certifications, projects, sectionOrder } = data
  const typo = getTypographyStyles(settings)

  const sectionHeader = (title: string) => (
    <h2 className="text-xs font-bold uppercase tracking-wide text-black border-b border-black pb-1 mb-2">{title}</h2>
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
                  <p className="font-bold text-black">{exp.position || fieldFallback(settings.contentLanguage, 'role')} - {exp.company || fieldFallback(settings.contentLanguage, 'company')}</p>
                  <p className="text-black">{formatDate(exp.startDate, settings.contentLanguage)} - {exp.endDate ? formatDate(exp.endDate, settings.contentLanguage) : fieldFallback(settings.contentLanguage, 'present')}</p>
                  {exp.description && <p className="text-black mt-1 whitespace-pre-line">{exp.description}</p>}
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
                  <p className="font-bold text-black">{edu.degree || fieldFallback(settings.contentLanguage, 'degree')} - {edu.institution || fieldFallback(settings.contentLanguage, 'institution')}</p>
                  <p className="text-black">{formatDate(edu.startDate, settings.contentLanguage)} - {edu.endDate ? formatDate(edu.endDate, settings.contentLanguage) : fieldFallback(settings.contentLanguage, 'present')}</p>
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
            <p className="text-black">{skills.join(', ')}</p>
          </div>
        )
      case 'languages':
        if (languages.length === 0) return null
        return (
          <div key={section} className="mb-4">
            {sectionHeader(heading(settings.contentLanguage, 'languages'))}
            <p className="text-black">{languages.map((l) => `${l.name} (${l.level})`).join(', ')}</p>
          </div>
        )
      case 'certifications':
        if (certifications.length === 0) return null
        return (
          <div key={section} className="mb-4">
            {sectionHeader(heading(settings.contentLanguage, 'certifications'))}
            <div className="space-y-1">
              {certifications.map((cert) => (
                <p key={cert.id} className="text-black">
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
                  <p className="font-bold text-black">{proj.name}</p>
                  {proj.description && <p className="text-black whitespace-pre-line">{proj.description}</p>}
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
      className="p-8 bg-white h-full text-black"
      style={{ fontFamily: typo.fontFamily, lineHeight: typo.lineHeight, fontSize: typo.fontSize.base }}
    >
      <div className="mb-4">
        <h1 className="font-bold text-black" style={{ fontSize: typo.fontSize.heading }}>
          {personalInfo.fullName || fieldFallback(settings.contentLanguage, 'fullName')}
        </h1>
        <p className="text-black" style={{ fontSize: typo.fontSize.subheading }}>{personalInfo.jobTitle || fieldFallback(settings.contentLanguage, 'jobTitle')}</p>
        <p className="text-black mt-1">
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
