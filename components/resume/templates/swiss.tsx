import type { ResumePreviewProps, SectionType } from './shared'
import { formatDate, getTypographyStyles, heading, renderLanguages, renderCertifications, renderProjects, renderCustomSections, renderOrderedSections, renderSummary, fieldFallback} from './shared'

export function SwissTemplate({ data, settings }: ResumePreviewProps) {
  const { personalInfo, summary, customSections, experiences, education, skills, languages, certifications, projects, sectionOrder } = data
  const primaryColor = settings.primaryColor
  const typo = getTypographyStyles(settings)

  const sectionHeader = (title: string) => (
    <h2 className="text-xs font-bold uppercase tracking-[0.15em] text-gray-500 mb-3">{title}</h2>
  )

  const renderSection = (section: SectionType) => {
    switch (section) {
      case 'experience':
        if (experiences.length === 0) return null
        return (
          <div key={section} className="mb-6">
            {sectionHeader(heading(settings.contentLanguage, 'experience'))}
            <div className="space-y-4">
              {experiences.map((exp) => (
                <div key={exp.id} className="grid grid-cols-[90px_1fr] gap-4">
                  <span className="text-gray-500">
                    {formatDate(exp.startDate, settings.contentLanguage)}—{exp.endDate ? formatDate(exp.endDate, settings.contentLanguage) : fieldFallback(settings.contentLanguage, 'present')}
                  </span>
                  <div>
                    <p className="font-semibold text-gray-900">{exp.position || fieldFallback(settings.contentLanguage, 'role')}</p>
                    <p className="text-gray-600">{exp.company || fieldFallback(settings.contentLanguage, 'company')}</p>
                    {exp.description && <p className="text-gray-500 mt-1 whitespace-pre-line">{exp.description}</p>}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )
      case 'education':
        if (education.length === 0) return null
        return (
          <div key={section} className="mb-6">
            {sectionHeader(heading(settings.contentLanguage, 'education'))}
            <div className="space-y-3">
              {education.map((edu) => (
                <div key={edu.id} className="grid grid-cols-[90px_1fr] gap-4">
                  <span className="text-gray-500">{formatDate(edu.endDate, settings.contentLanguage) || formatDate(edu.startDate, settings.contentLanguage)}</span>
                  <div>
                    <p className="font-semibold text-gray-900">{edu.degree || fieldFallback(settings.contentLanguage, 'degree')}</p>
                    <p className="text-gray-600">{edu.institution || fieldFallback(settings.contentLanguage, 'institution')}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )
      case 'skills':
        if (skills.length === 0) return null
        return (
          <div key={section} className="mb-6">
            {sectionHeader(heading(settings.contentLanguage, 'skills'))}
            <p className="text-gray-700">{skills.join(' · ')}</p>
          </div>
        )
      case 'languages':
        if (languages.length === 0) return null
        return (
          <div key={section} className="mb-6">
            {sectionHeader(heading(settings.contentLanguage, 'languages'))}
            {renderLanguages(languages, primaryColor)}
          </div>
        )
      case 'certifications':
        if (certifications.length === 0) return null
        return (
          <div key={section} className="mb-6">
            {sectionHeader(heading(settings.contentLanguage, 'certifications'))}
            {renderCertifications(certifications, primaryColor, settings.contentLanguage)}
          </div>
        )
      case 'projects':
        if (projects.length === 0) return null
        return (
          <div key={section} className="mb-6">
            {sectionHeader(heading(settings.contentLanguage, 'projects'))}
            {renderProjects(projects, primaryColor)}
          </div>
        )
      default:
        return null
    }
  }

  return (
    <div className="p-9 bg-white h-full" style={{ fontFamily: typo.fontFamily, lineHeight: typo.lineHeight, fontSize: typo.fontSize.base }}>
      <div className="grid grid-cols-[1fr_auto] items-end gap-4">
        <h1 className="font-bold text-gray-900 uppercase tracking-tight" style={{ fontSize: typo.fontSize.heading }}>
          {personalInfo.fullName || fieldFallback(settings.contentLanguage, 'fullName')}
        </h1>
        <div className="text-right text-gray-500">
          {personalInfo.email && <p>{personalInfo.email}</p>}
          {personalInfo.phone && <p>{personalInfo.phone}</p>}
        </div>
      </div>
      <p className="text-gray-600 mb-3" style={{ fontSize: typo.fontSize.subheading }}>{personalInfo.jobTitle || fieldFallback(settings.contentLanguage, 'jobTitle')}</p>
      <div className="h-1 w-full mb-6" style={{ backgroundColor: primaryColor }} />
      {renderSummary(summary)}
      {renderOrderedSections(sectionOrder, renderSection, () => renderCustomSections(customSections, { contentLanguage: settings.contentLanguage }))}
    </div>
  )
}
