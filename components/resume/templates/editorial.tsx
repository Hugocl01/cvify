import type { ResumePreviewProps, SectionType } from './shared'
import { formatDate, getTypographyStyles, heading, renderLanguages, renderCertifications, renderProjects, renderCustomSections, renderOrderedSections, renderSummary, fieldFallback} from './shared'

export function EditorialTemplate({ data, settings }: ResumePreviewProps) {
  const { personalInfo, summary, customSections, experiences, education, skills, languages, certifications, projects, sectionOrder } = data
  const primaryColor = settings.primaryColor
  const typo = getTypographyStyles(settings)

  const renderSection = (section: SectionType) => {
    switch (section) {
      case 'experience':
        if (experiences.length === 0) return null
        return (
          <div key={section} className="mb-8">
            <h2 className="text-sm font-medium text-gray-500 mb-4">{heading(settings.contentLanguage, 'experience')}</h2>
            <div className="space-y-5">
              {experiences.map((exp) => (
                <div key={exp.id}>
                  <div className="flex justify-between items-baseline gap-4">
                    <h3 className="font-semibold text-gray-900">{exp.position || fieldFallback(settings.contentLanguage, 'role')}</h3>
                    <span className="text-xs text-gray-500 shrink-0">
                      {formatDate(exp.startDate, settings.contentLanguage)} – {exp.endDate ? formatDate(exp.endDate, settings.contentLanguage) : fieldFallback(settings.contentLanguage, 'present')}
                    </span>
                  </div>
                  <p className="text-sm mt-0.5" style={{ color: primaryColor }}>{exp.company || fieldFallback(settings.contentLanguage, 'company')}</p>
                  {exp.description && <p className="text-sm text-gray-500 mt-2 leading-relaxed max-w-md whitespace-pre-line">{exp.description}</p>}
                </div>
              ))}
            </div>
          </div>
        )
      case 'education':
        if (education.length === 0) return null
        return (
          <div key={section} className="mb-8">
            <h2 className="text-sm font-medium text-gray-500 mb-4">{heading(settings.contentLanguage, 'education')}</h2>
            <div className="space-y-3">
              {education.map((edu) => (
                <div key={edu.id}>
                  <div className="flex justify-between items-baseline gap-4">
                    <h3 className="font-semibold text-gray-900">{edu.degree || fieldFallback(settings.contentLanguage, 'degree')}</h3>
                    <span className="text-xs text-gray-500 shrink-0">{formatDate(edu.endDate, settings.contentLanguage) || formatDate(edu.startDate, settings.contentLanguage)}</span>
                  </div>
                  <p className="text-sm" style={{ color: primaryColor }}>{edu.institution || fieldFallback(settings.contentLanguage, 'institution')}</p>
                </div>
              ))}
            </div>
          </div>
        )
      case 'projects':
        if (projects.length === 0) return null
        return (
          <div key={section} className="mb-8">
            <h2 className="text-sm font-medium text-gray-500 mb-4">{heading(settings.contentLanguage, 'projects')}</h2>
            {renderProjects(projects, primaryColor)}
          </div>
        )
      default:
        return null
    }
  }

  return (
    <div className="grid grid-cols-[minmax(0,1fr)_2.4fr] gap-10 p-10 bg-white h-full" style={{ fontFamily: typo.fontFamily, lineHeight: typo.lineHeight }}>
      <div className="pt-2">
        <div className="text-xs text-gray-500 space-y-1.5">
          {personalInfo.email && <p>{personalInfo.email}</p>}
          {personalInfo.phone && <p>{personalInfo.phone}</p>}
          {personalInfo.location && <p>{personalInfo.location}</p>}
          {personalInfo.website && <p>{personalInfo.website.replace(/^https?:\/\//, '')}</p>}
          {personalInfo.linkedin && <p>{personalInfo.linkedin.replace(/^https?:\/\//, '')}</p>}
        </div>

        {skills.length > 0 && (
          <div className="mt-8">
            <h2 className="text-sm font-medium text-gray-500 mb-3">{heading(settings.contentLanguage, 'skills')}</h2>
            <div className="space-y-1.5">
              {skills.map((skill) => (
                <p key={skill} className="text-sm text-gray-700">{skill}</p>
              ))}
            </div>
          </div>
        )}

        {languages.length > 0 && (
          <div className="mt-8">
            <h2 className="text-sm font-medium text-gray-500 mb-3">{heading(settings.contentLanguage, 'languages')}</h2>
            {renderLanguages(languages, primaryColor, 'list')}
          </div>
        )}

        {certifications.length > 0 && (
          <div className="mt-8">
            <h2 className="text-sm font-medium text-gray-500 mb-3">{heading(settings.contentLanguage, 'certifications')}</h2>
            {renderCertifications(certifications, primaryColor, settings.contentLanguage)}
          </div>
        )}
      </div>

      <div>
        <h1
          className="font-bold text-gray-900 balance -ml-0.5"
          style={{ fontSize: '2.75rem', lineHeight: 1.05, letterSpacing: '-0.02em' }}
        >
          {personalInfo.fullName || fieldFallback(settings.contentLanguage, 'fullName')}
        </h1>
        <p className="text-lg mt-2 mb-10" style={{ color: primaryColor }}>{personalInfo.jobTitle || fieldFallback(settings.contentLanguage, 'jobTitle')}</p>
        {renderSummary(summary, { dark: true })}
        {renderOrderedSections(sectionOrder, renderSection, () => renderCustomSections(customSections, { dark: true, contentLanguage: settings.contentLanguage }))}
      </div>
    </div>
  )
}
