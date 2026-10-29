import { isBuiltinSection } from '@/types/resume'
import type { ResumePreviewProps, SectionType } from './shared'
import { formatDate, getTypographyStyles, heading, renderCertifications, renderProjects, renderCustomSections, renderSummary, fieldFallback} from './shared'

export function EditorialColumnsTemplate({ data, settings }: ResumePreviewProps) {
  const { personalInfo, summary, customSections, experiences, education, skills, languages, certifications, projects, sectionOrder } = data
  const primaryColor = settings.primaryColor
  const typo = getTypographyStyles(settings)

  const sectionHeader = (title: string) => (
    <h2 className="text-xs font-bold uppercase tracking-wide mb-2" style={{ color: primaryColor }}>{title}</h2>
  )

  const renderSection = (section: SectionType) => {
    switch (section) {
      case 'experience':
        if (experiences.length === 0) return null
        return (
          <div key={section} className="break-inside-avoid mb-4">
            {sectionHeader(heading(settings.contentLanguage, 'experience'))}
            <div className="space-y-3">
              {experiences.map((exp) => (
                <div key={exp.id} className="break-inside-avoid">
                  <p className="font-semibold text-gray-900">{exp.position || fieldFallback(settings.contentLanguage, 'role')}</p>
                  <p className="text-gray-600">
                    {exp.company || fieldFallback(settings.contentLanguage, 'company')} · {formatDate(exp.startDate, settings.contentLanguage)}–{exp.endDate ? formatDate(exp.endDate, settings.contentLanguage) : fieldFallback(settings.contentLanguage, 'present')}
                  </p>
                  {exp.description && <p className="text-gray-500 mt-1 whitespace-pre-line">{exp.description}</p>}
                </div>
              ))}
            </div>
          </div>
        )
      case 'education':
        if (education.length === 0) return null
        return (
          <div key={section} className="break-inside-avoid mb-4">
            {sectionHeader(heading(settings.contentLanguage, 'education'))}
            <div className="space-y-2">
              {education.map((edu) => (
                <div key={edu.id} className="break-inside-avoid">
                  <p className="font-semibold text-gray-900">{edu.degree || fieldFallback(settings.contentLanguage, 'degree')}</p>
                  <p className="text-gray-600">{edu.institution || fieldFallback(settings.contentLanguage, 'institution')}</p>
                </div>
              ))}
            </div>
          </div>
        )
      case 'skills':
        if (skills.length === 0) return null
        return (
          <div key={section} className="break-inside-avoid mb-4">
            {sectionHeader(heading(settings.contentLanguage, 'skills'))}
            <p className="text-gray-600">{skills.join(', ')}</p>
          </div>
        )
      case 'languages':
        if (languages.length === 0) return null
        return (
          <div key={section} className="break-inside-avoid mb-4">
            {sectionHeader(heading(settings.contentLanguage, 'languages'))}
            <p className="text-gray-600">{languages.map((l) => `${l.name} (${l.level})`).join(', ')}</p>
          </div>
        )
      case 'certifications':
        if (certifications.length === 0) return null
        return (
          <div key={section} className="break-inside-avoid mb-4">
            {sectionHeader(heading(settings.contentLanguage, 'certifications'))}
            {renderCertifications(certifications, primaryColor, settings.contentLanguage)}
          </div>
        )
      case 'projects':
        if (projects.length === 0) return null
        return (
          <div key={section} className="break-inside-avoid mb-4">
            {sectionHeader(heading(settings.contentLanguage, 'projects'))}
            {renderProjects(projects, primaryColor)}
          </div>
        )
      default:
        return null
    }
  }

  return (
    <div className="p-8 bg-white h-full" style={{ fontFamily: typo.fontFamily, lineHeight: typo.lineHeight, fontSize: typo.fontSize.base }}>
      <div className="text-center mb-6 pb-4 border-b-2" style={{ borderColor: primaryColor }}>
        <h1 className="font-bold text-gray-900" style={{ fontSize: typo.fontSize.heading }}>{personalInfo.fullName || fieldFallback(settings.contentLanguage, 'fullName')}</h1>
        <p className="text-gray-600 mt-1" style={{ fontSize: typo.fontSize.subheading }}>{personalInfo.jobTitle || fieldFallback(settings.contentLanguage, 'jobTitle')}</p>
        <p className="text-gray-500 mt-2">
          {[personalInfo.email, personalInfo.phone, personalInfo.location].filter(Boolean).join('  ·  ')}
        </p>
      </div>
      {renderSummary(summary, { center: true })}
      <div className="columns-2 gap-8">{sectionOrder.filter(isBuiltinSection).map(renderSection)}</div>
      {renderCustomSections(customSections, { center: true, contentLanguage: settings.contentLanguage })}
    </div>
  )
}
