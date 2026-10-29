import type { ResumePreviewProps, SectionType } from './shared'
import { formatDate, getTypographyStyles, heading, renderLanguages, renderCertifications, renderCustomSections, renderOrderedSections, renderSummary, fieldFallback} from './shared'

export function MonochromeTemplate({ data, settings }: ResumePreviewProps) {
  const { personalInfo, summary, customSections, experiences, education, skills, languages, certifications, projects, sectionOrder } = data
  const typo = getTypographyStyles(settings)

  const sectionHeader = (title: string) => (
    <h2 className="text-xs font-semibold uppercase tracking-[0.2em] text-gray-500 mb-2">{title}</h2>
  )

  const renderSection = (section: SectionType) => {
    switch (section) {
      case 'experience':
        if (experiences.length === 0) return null
        return (
          <div key={section} className="mb-5">
            {sectionHeader(heading(settings.contentLanguage, 'experience'))}
            <div className="space-y-3">
              {experiences.map((exp) => (
                <div key={exp.id} className="flex justify-between items-baseline gap-3">
                  <div>
                    <p className="font-semibold text-gray-900">{exp.position || fieldFallback(settings.contentLanguage, 'role')}</p>
                    <p className="text-gray-600 italic">{exp.company || fieldFallback(settings.contentLanguage, 'company')}</p>
                    {exp.description && <p className="text-gray-500 mt-1 max-w-md whitespace-pre-line">{exp.description}</p>}
                  </div>
                  <span className="text-gray-500 shrink-0">
                    {formatDate(exp.startDate, settings.contentLanguage)} - {exp.endDate ? formatDate(exp.endDate, settings.contentLanguage) : fieldFallback(settings.contentLanguage, 'present')}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )
      case 'education':
        if (education.length === 0) return null
        return (
          <div key={section} className="mb-5">
            {sectionHeader(heading(settings.contentLanguage, 'education'))}
            <div className="space-y-2">
              {education.map((edu) => (
                <div key={edu.id} className="flex justify-between items-baseline gap-3">
                  <div>
                    <p className="font-semibold text-gray-900">{edu.degree || fieldFallback(settings.contentLanguage, 'degree')}</p>
                    <p className="text-gray-600 italic">{edu.institution || fieldFallback(settings.contentLanguage, 'institution')}</p>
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
            {sectionHeader(heading(settings.contentLanguage, 'skills'))}
            <p className="text-gray-700">{skills.join(' · ')}</p>
          </div>
        )
      case 'languages':
        if (languages.length === 0) return null
        return (
          <div key={section} className="mb-5">
            {sectionHeader(heading(settings.contentLanguage, 'languages'))}
            {renderLanguages(languages, '#111827', 'list')}
          </div>
        )
      case 'certifications':
        if (certifications.length === 0) return null
        return (
          <div key={section} className="mb-5">
            {sectionHeader(heading(settings.contentLanguage, 'certifications'))}
            {renderCertifications(certifications, '#111827', settings.contentLanguage)}
          </div>
        )
      case 'projects':
        if (projects.length === 0) return null
        return (
          <div key={section} className="mb-5">
            {sectionHeader(heading(settings.contentLanguage, 'projects'))}
            <div className="space-y-2">
              {projects.map((proj) => (
                <div key={proj.id}>
                  <p className="font-semibold text-gray-900">{proj.name}</p>
                  {proj.description && <p className="text-gray-500 whitespace-pre-line">{proj.description}</p>}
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
    <div className="p-10 bg-white h-full" style={{ fontFamily: typo.fontFamily, lineHeight: typo.lineHeight, fontSize: typo.fontSize.base }}>
      <div className="text-center mb-6 pb-4 border-b border-gray-300">
        <h1 className="font-semibold text-gray-900" style={{ fontSize: typo.fontSize.heading }}>
          {personalInfo.fullName || fieldFallback(settings.contentLanguage, 'fullName')}
        </h1>
        <p className="text-gray-500 uppercase tracking-[0.2em] mt-1" style={{ fontSize: typo.fontSize.subheading }}>
          {personalInfo.jobTitle || fieldFallback(settings.contentLanguage, 'jobTitle')}
        </p>
        <p className="text-gray-500 mt-2">
          {[personalInfo.email, personalInfo.phone, personalInfo.location].filter(Boolean).join('   ·   ')}
        </p>
      </div>
      {renderSummary(summary, { center: true })}
      {renderOrderedSections(sectionOrder, renderSection, () => renderCustomSections(customSections, { center: true, contentLanguage: settings.contentLanguage }))}
    </div>
  )
}
