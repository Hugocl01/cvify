import type { ResumePreviewProps, SectionType } from './shared'
import { formatDate, getTypographyStyles, heading, renderLanguages, renderCertifications, renderProjects, renderCustomSections, renderOrderedSections, renderSummary, fieldFallback} from './shared'

export function ProfessionalTemplate({ data, settings }: ResumePreviewProps) {
  const { personalInfo, summary, customSections, experiences, education, skills, languages, certifications, projects, sectionOrder } = data
  const primaryColor = settings.primaryColor
  const typo = getTypographyStyles(settings)

  const renderSection = (section: SectionType) => {
    const sectionHeader = (title: string) => (
      <h2 className="text-xs font-bold uppercase tracking-wider mb-3 pb-1 border-b-2" style={{ color: primaryColor, borderColor: primaryColor }}>
        {title}
      </h2>
    )

    switch (section) {
      case 'experience':
        if (experiences.length === 0) return null
        return (
          <div key={section} className="mb-5">
            {sectionHeader(heading(settings.contentLanguage, 'experience'))}
            <div className="space-y-3">
              {experiences.map((exp) => (
                <div key={exp.id} className="flex gap-3">
                  <div className="w-1 rounded-full shrink-0" style={{ backgroundColor: primaryColor + '30' }} />
                  <div className="flex-1">
                    <div className="flex justify-between items-baseline">
                      <h3 className="font-semibold text-sm text-gray-900">{exp.position}</h3>
                      <span className="text-xs text-gray-500">{formatDate(exp.startDate, settings.contentLanguage)} - {exp.endDate ? formatDate(exp.endDate, settings.contentLanguage) : fieldFallback(settings.contentLanguage, 'present')}</span>
                    </div>
                    <p className="text-sm text-gray-600">{exp.company}</p>
                    {exp.description && <p className="text-xs text-gray-500 mt-1 leading-relaxed whitespace-pre-line">{exp.description}</p>}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )
      case 'education':
        if (education.length === 0) return null
        return (
          <div key={section} className="mb-5">
            {/* Kept as "Formación Académica" / "Academic Background" rather than the shared heading() helper, to preserve this template's stylistic variant */}
            {sectionHeader(settings.contentLanguage === 'en' ? 'Academic Background' : 'Formación Académica')}
            <div className="space-y-2">
              {education.map((edu) => (
                <div key={edu.id} className="flex justify-between items-baseline">
                  <div>
                    <span className="font-medium text-sm text-gray-900">{edu.degree}</span>
                    <span className="text-sm text-gray-500"> — {edu.institution}</span>
                  </div>
                  <span className="text-xs text-gray-500">{formatDate(edu.endDate, settings.contentLanguage) || formatDate(edu.startDate, settings.contentLanguage)}</span>
                </div>
              ))}
            </div>
          </div>
        )
      case 'skills':
        if (skills.length === 0) return null
        return (
          <div key={section} className="mb-5">
            {sectionHeader(heading(settings.contentLanguage, 'skills'))}
            <div className="flex flex-wrap gap-1.5">
              {skills.map((skill) => (
                <span key={skill} className="px-2 py-0.5 text-xs rounded text-white" style={{ backgroundColor: primaryColor }}>{skill}</span>
              ))}
            </div>
          </div>
        )
      case 'languages':
        if (languages.length === 0) return null
        return (
          <div key={section} className="mb-5">
            {sectionHeader(heading(settings.contentLanguage, 'languages'))}
            {renderLanguages(languages, primaryColor, 'list')}
          </div>
        )
      case 'certifications':
        if (certifications.length === 0) return null
        return (
          <div key={section} className="mb-5">
            {sectionHeader(heading(settings.contentLanguage, 'certifications'))}
            {renderCertifications(certifications, primaryColor, settings.contentLanguage)}
          </div>
        )
      case 'projects':
        if (projects.length === 0) return null
        return (
          <div key={section} className="mb-5">
            {sectionHeader(heading(settings.contentLanguage, 'projects'))}
            {renderProjects(projects, primaryColor)}
          </div>
        )
      default:
        return null
    }
  }

  return (
    <div className="h-full bg-white" style={{ fontFamily: typo.fontFamily, lineHeight: typo.lineHeight }}>
      <div className="p-6 text-white" style={{ backgroundColor: primaryColor }}>
        <div className="flex items-center gap-4">
          {personalInfo.photo && (
            <div className="w-14 h-14 rounded overflow-hidden border-2 border-white/30 shrink-0">
              <img src={personalInfo.photo} alt="" className="w-full h-full object-cover" />
            </div>
          )}
          <div>
            <h1 className="text-xl font-bold">{personalInfo.fullName || fieldFallback(settings.contentLanguage, 'fullName')}</h1>
            <p className="text-sm opacity-90">{personalInfo.jobTitle || fieldFallback(settings.contentLanguage, 'jobTitle')}</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-4 mt-3 text-xs opacity-80">
          {personalInfo.email && <span>{personalInfo.email}</span>}
          {personalInfo.phone && <span>{personalInfo.phone}</span>}
          {personalInfo.location && <span>{personalInfo.location}</span>}
        </div>
      </div>
      <div className="p-6">
        {renderSummary(summary)}
        {renderOrderedSections(sectionOrder, renderSection, () => renderCustomSections(customSections, { contentLanguage: settings.contentLanguage }))}
      </div>
    </div>
  )
}
