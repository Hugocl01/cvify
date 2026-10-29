import type { ResumePreviewProps, SectionType } from './shared'
import { formatDate, getTypographyStyles, heading, renderCustomSections, renderOrderedSections, renderSummary, fieldFallback} from './shared'

export function ATSCompactTemplate({ data, settings }: ResumePreviewProps) {
  const { personalInfo, summary, customSections, experiences, education, skills, languages, certifications, projects, sectionOrder } = data
  const primaryColor = settings.primaryColor
  const typo = getTypographyStyles(settings)

  const sectionHeader = (title: string) => (
    <h2 className="text-[11px] font-bold uppercase tracking-wide mb-1.5" style={{ color: primaryColor }}>{title}</h2>
  )

  const renderSection = (section: SectionType) => {
    switch (section) {
      case 'experience':
        if (experiences.length === 0) return null
        return (
          <div key={section} className="mb-2.5">
            {sectionHeader(heading(settings.contentLanguage, 'experience'))}
            <div className="space-y-1.5">
              {experiences.map((exp) => (
                <div key={exp.id}>
                  <p className="font-bold text-gray-900">
                    {exp.position || fieldFallback(settings.contentLanguage, 'role')} - {exp.company || fieldFallback(settings.contentLanguage, 'company')}
                    <span className="font-normal text-gray-500"> ({formatDate(exp.startDate, settings.contentLanguage)} - {exp.endDate ? formatDate(exp.endDate, settings.contentLanguage) : fieldFallback(settings.contentLanguage, 'present')})</span>
                  </p>
                  {exp.description && <p className="text-gray-600 whitespace-pre-line">{exp.description}</p>}
                </div>
              ))}
            </div>
          </div>
        )
      case 'education':
        if (education.length === 0) return null
        return (
          <div key={section} className="mb-2.5">
            {sectionHeader(heading(settings.contentLanguage, 'education'))}
            <div className="space-y-1">
              {education.map((edu) => (
                <p key={edu.id} className="text-gray-900">
                  <span className="font-bold">{edu.degree || fieldFallback(settings.contentLanguage, 'degree')}</span> - {edu.institution || fieldFallback(settings.contentLanguage, 'institution')}
                  <span className="text-gray-500"> ({formatDate(edu.endDate, settings.contentLanguage) || formatDate(edu.startDate, settings.contentLanguage)})</span>
                </p>
              ))}
            </div>
          </div>
        )
      case 'skills':
        if (skills.length === 0) return null
        return (
          <div key={section} className="mb-2.5">
            {sectionHeader(heading(settings.contentLanguage, 'skills'))}
            <p className="text-gray-700">{skills.join(', ')}</p>
          </div>
        )
      case 'languages':
        if (languages.length === 0) return null
        return (
          <div key={section} className="mb-2.5">
            {sectionHeader(heading(settings.contentLanguage, 'languages'))}
            <p className="text-gray-700">{languages.map((l) => `${l.name} (${l.level})`).join(', ')}</p>
          </div>
        )
      case 'certifications':
        if (certifications.length === 0) return null
        return (
          <div key={section} className="mb-2.5">
            {sectionHeader(heading(settings.contentLanguage, 'certifications'))}
            <p className="text-gray-700">{certifications.map((c) => `${c.name} - ${c.issuer}`).join('; ')}</p>
          </div>
        )
      case 'projects':
        if (projects.length === 0) return null
        return (
          <div key={section} className="mb-2.5">
            {sectionHeader(heading(settings.contentLanguage, 'projects'))}
            <div className="space-y-1">
              {projects.map((proj) => (
                <p key={proj.id} className="text-gray-700">
                  <span className="font-bold text-gray-900">{proj.name}</span>
                  {proj.description && ` - ${proj.description}`}
                </p>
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
      className="p-6 bg-white h-full"
      style={{ fontFamily: typo.fontFamily, lineHeight: typo.lineHeight, fontSize: typo.fontSize.base }}
    >
      <div className="mb-3">
        <h1 className="font-bold text-gray-900" style={{ fontSize: typo.fontSize.heading }}>
          {personalInfo.fullName || fieldFallback(settings.contentLanguage, 'fullName')}
        </h1>
        <p className="text-gray-600">
          {personalInfo.jobTitle || fieldFallback(settings.contentLanguage, 'jobTitle')} — {[personalInfo.email, personalInfo.phone, personalInfo.location].filter(Boolean).join(' | ')}
        </p>
      </div>
      {renderSummary(summary)}
      {renderOrderedSections(sectionOrder, renderSection, () => renderCustomSections(customSections, { contentLanguage: settings.contentLanguage }))}
    </div>
  )
}
