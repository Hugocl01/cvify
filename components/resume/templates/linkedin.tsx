import type { ResumePreviewProps, SectionType } from './shared'
import { formatDate, getTypographyStyles, heading, renderLanguages, renderCertifications, renderProjects, renderContactLinks, renderCustomSections, renderOrderedSections, renderSummary, fieldFallback} from './shared'

export function LinkedInTemplate({ data, settings }: ResumePreviewProps) {
  const { personalInfo, summary, customSections, experiences, education, skills, languages, certifications, projects, sectionOrder } = data
  const primaryColor = settings.primaryColor
  const typo = getTypographyStyles(settings)

  const renderSection = (section: SectionType) => {
    switch (section) {
      case 'experience':
        if (experiences.length === 0) return null
        return (
          <div key={section} className="mb-5">
            <h2 className="text-sm font-semibold text-gray-900 mb-3 flex items-center gap-2">
              <span className="w-1 h-4 rounded-full" style={{ backgroundColor: primaryColor }} />
              {heading(settings.contentLanguage, 'experience')}
            </h2>
            <div className="space-y-4">
              {experiences.map((exp) => (
                <div key={exp.id} className="pl-3 border-l-2 border-gray-100">
                  <div className="flex justify-between items-baseline">
                    <h3 className="font-medium text-sm text-gray-900">{exp.position || fieldFallback(settings.contentLanguage, 'role')}</h3>
                    <span className="text-xs text-gray-500 shrink-0 ml-2">
                      {formatDate(exp.startDate, settings.contentLanguage)} - {exp.endDate ? formatDate(exp.endDate, settings.contentLanguage) : fieldFallback(settings.contentLanguage, 'present')}
                    </span>
                  </div>
                  <p className="text-sm text-gray-600">{exp.company || fieldFallback(settings.contentLanguage, 'company')}</p>
                  {exp.description && (
                    <p className="text-xs text-gray-500 mt-1.5 leading-relaxed whitespace-pre-line">{exp.description}</p>
                  )}
                </div>
              ))}
            </div>
          </div>
        )
      case 'education':
        if (education.length === 0) return null
        return (
          <div key={section} className="mb-5">
            <h2 className="text-sm font-semibold text-gray-900 mb-3 flex items-center gap-2">
              <span className="w-1 h-4 rounded-full" style={{ backgroundColor: primaryColor }} />
              {heading(settings.contentLanguage, 'education')}
            </h2>
            <div className="space-y-3">
              {education.map((edu) => (
                <div key={edu.id} className="pl-3 border-l-2 border-gray-100">
                  <div className="flex justify-between items-baseline">
                    <h3 className="font-medium text-sm text-gray-900">{edu.degree || fieldFallback(settings.contentLanguage, 'degree')}</h3>
                    <span className="text-xs text-gray-500 shrink-0 ml-2">
                      {formatDate(edu.startDate, settings.contentLanguage)} - {edu.endDate ? formatDate(edu.endDate, settings.contentLanguage) : fieldFallback(settings.contentLanguage, 'present')}
                    </span>
                  </div>
                  <p className="text-sm text-gray-600">{edu.institution || fieldFallback(settings.contentLanguage, 'institution')}</p>
                  {edu.description && (
                    <p className="text-xs text-gray-500 mt-1 leading-relaxed whitespace-pre-line">{edu.description}</p>
                  )}
                </div>
              ))}
            </div>
          </div>
        )
      case 'skills':
        if (skills.length === 0) return null
        return (
          <div key={section} className="mb-5">
            <h2 className="text-sm font-semibold text-gray-900 mb-3 flex items-center gap-2">
              <span className="w-1 h-4 rounded-full" style={{ backgroundColor: primaryColor }} />
              {heading(settings.contentLanguage, 'skills')}
            </h2>
            <div className="flex flex-wrap gap-1.5">
              {skills.map((skill) => (
                <span key={skill} className="px-2 py-0.5 text-xs rounded bg-gray-100 text-gray-700">{skill}</span>
              ))}
            </div>
          </div>
        )
      case 'languages':
        if (languages.length === 0) return null
        return (
          <div key={section} className="mb-5">
            <h2 className="text-sm font-semibold text-gray-900 mb-3 flex items-center gap-2">
              <span className="w-1 h-4 rounded-full" style={{ backgroundColor: primaryColor }} />
              {heading(settings.contentLanguage, 'languages')}
            </h2>
            {renderLanguages(languages, primaryColor)}
          </div>
        )
      case 'certifications':
        if (certifications.length === 0) return null
        return (
          <div key={section} className="mb-5">
            <h2 className="text-sm font-semibold text-gray-900 mb-3 flex items-center gap-2">
              <span className="w-1 h-4 rounded-full" style={{ backgroundColor: primaryColor }} />
              {heading(settings.contentLanguage, 'certifications')}
            </h2>
            {renderCertifications(certifications, primaryColor, settings.contentLanguage)}
          </div>
        )
      case 'projects':
        if (projects.length === 0) return null
        return (
          <div key={section} className="mb-5">
            <h2 className="text-sm font-semibold text-gray-900 mb-3 flex items-center gap-2">
              <span className="w-1 h-4 rounded-full" style={{ backgroundColor: primaryColor }} />
              {heading(settings.contentLanguage, 'projects')}
            </h2>
            {renderProjects(projects, primaryColor)}
          </div>
        )
      default:
        return null
    }
  }

  return (
    <div className="p-8 bg-white h-full" style={{ fontFamily: typo.fontFamily, lineHeight: typo.lineHeight }}>
      <div className="mb-6">
        <div className="flex items-start gap-4">
          {personalInfo.photo && (
            <div className="w-16 h-16 rounded-full overflow-hidden shrink-0 border border-gray-200">
              <img src={personalInfo.photo} alt="" className="w-full h-full object-cover" />
            </div>
          )}
          <div className="flex-1">
            <h1 className="font-bold text-gray-900" style={{ fontSize: typo.fontSize.heading }}>
              {personalInfo.fullName || fieldFallback(settings.contentLanguage, 'fullName')}
            </h1>
            <p className="text-gray-600 mt-0.5" style={{ fontSize: typo.fontSize.subheading }}>
              {personalInfo.jobTitle || fieldFallback(settings.contentLanguage, 'jobTitle')}
            </p>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-2 text-xs text-gray-500">
              {personalInfo.location && <span>{personalInfo.location}</span>}
              {personalInfo.email && <span>{personalInfo.email}</span>}
              {personalInfo.phone && <span>{personalInfo.phone}</span>}
              {renderContactLinks(personalInfo)}
            </div>
          </div>
        </div>
        <div className="mt-4 h-0.5 w-full" style={{ backgroundColor: primaryColor }} />
      </div>

      {renderSummary(summary)}
      {renderOrderedSections(sectionOrder, renderSection, () => renderCustomSections(customSections, { contentLanguage: settings.contentLanguage }))}
    </div>
  )
}
