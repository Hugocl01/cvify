import type { ResumePreviewProps, SectionType } from './shared'
import { formatDate, getTypographyStyles, heading, renderLanguages, renderCertifications, renderProjects, renderCustomSections, renderOrderedSections, renderSummary, fieldFallback} from './shared'

export function PhotoBannerTemplate({ data, settings }: ResumePreviewProps) {
  const { personalInfo, summary, customSections, experiences, education, skills, languages, certifications, projects, sectionOrder } = data
  const primaryColor = settings.primaryColor
  const typo = getTypographyStyles(settings)

  const renderSection = (section: SectionType) => {
    switch (section) {
      case 'experience':
        if (experiences.length === 0) return null
        return (
          <div key={section} className="mb-5">
            <h2 className="text-sm font-bold text-gray-900 mb-3 pb-1 border-b">{heading(settings.contentLanguage, 'experience')}</h2>
            <div className="space-y-3 text-xs">
              {experiences.map((exp) => (
                <div key={exp.id}>
                  <div className="flex justify-between items-baseline">
                    <h3 className="font-semibold text-gray-900">{exp.position || fieldFallback(settings.contentLanguage, 'role')}</h3>
                    <span className="text-gray-500">{formatDate(exp.startDate, settings.contentLanguage)} - {exp.endDate ? formatDate(exp.endDate, settings.contentLanguage) : fieldFallback(settings.contentLanguage, 'present')}</span>
                  </div>
                  <p style={{ color: primaryColor }}>{exp.company || fieldFallback(settings.contentLanguage, 'company')}</p>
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
            <h2 className="text-sm font-bold text-gray-900 mb-3 pb-1 border-b">{heading(settings.contentLanguage, 'education')}</h2>
            <div className="space-y-2 text-xs">
              {education.map((edu) => (
                <div key={edu.id} className="flex justify-between items-baseline">
                  <div>
                    <span className="font-semibold text-gray-900">{edu.degree || fieldFallback(settings.contentLanguage, 'degree')}</span>
                    <span className="text-gray-500"> — {edu.institution || fieldFallback(settings.contentLanguage, 'institution')}</span>
                  </div>
                  <span className="text-gray-500 shrink-0">{formatDate(edu.endDate, settings.contentLanguage) || formatDate(edu.startDate, settings.contentLanguage)}</span>
                </div>
              ))}
            </div>
          </div>
        )
      case 'skills':
        if (skills.length === 0) return null
        return (
          <div key={section} className="mb-5">
            <h2 className="text-sm font-bold text-gray-900 mb-3">{heading(settings.contentLanguage, 'skills')}</h2>
            <div className="flex flex-wrap gap-1.5">
              {skills.map((skill) => (
                <span key={skill} className="px-2 py-0.5 text-xs rounded" style={{ backgroundColor: primaryColor + '15', color: primaryColor }}>{skill}</span>
              ))}
            </div>
          </div>
        )
      case 'languages':
        if (languages.length === 0) return null
        return (
          <div key={section} className="mb-5">
            <h2 className="text-sm font-bold text-gray-900 mb-3">{heading(settings.contentLanguage, 'languages')}</h2>
            {renderLanguages(languages, primaryColor)}
          </div>
        )
      case 'certifications':
        if (certifications.length === 0) return null
        return (
          <div key={section} className="mb-5">
            <h2 className="text-sm font-bold text-gray-900 mb-3">{heading(settings.contentLanguage, 'certifications')}</h2>
            {renderCertifications(certifications, primaryColor, settings.contentLanguage)}
          </div>
        )
      case 'projects':
        if (projects.length === 0) return null
        return (
          <div key={section} className="mb-5">
            <h2 className="text-sm font-bold text-gray-900 mb-3">{heading(settings.contentLanguage, 'projects')}</h2>
            {renderProjects(projects, primaryColor)}
          </div>
        )
      default:
        return null
    }
  }

  return (
    <div className="bg-white h-full" style={{ fontFamily: typo.fontFamily, lineHeight: typo.lineHeight }}>
      <div className="relative h-40 overflow-hidden" style={{ backgroundColor: primaryColor }}>
        {personalInfo.photo && (
          <img src={personalInfo.photo} alt="" className="w-full h-full object-cover" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
        <div className="absolute bottom-0 left-0 right-0 p-6 text-white">
          <h1 className="text-2xl font-bold">{personalInfo.fullName || fieldFallback(settings.contentLanguage, 'fullName')}</h1>
          <p className="opacity-90" style={{ fontSize: typo.fontSize.subheading }}>{personalInfo.jobTitle || fieldFallback(settings.contentLanguage, 'jobTitle')}</p>
        </div>
      </div>
      <div className="p-6">
        <div className="flex flex-wrap gap-3 mb-5 text-xs text-gray-500">
          {personalInfo.email && <span>{personalInfo.email}</span>}
          {personalInfo.phone && <span>{personalInfo.phone}</span>}
          {personalInfo.location && <span>{personalInfo.location}</span>}
        </div>
        {renderSummary(summary)}
        {renderOrderedSections(sectionOrder, renderSection, () => renderCustomSections(customSections, { contentLanguage: settings.contentLanguage }))}
      </div>
    </div>
  )
}
