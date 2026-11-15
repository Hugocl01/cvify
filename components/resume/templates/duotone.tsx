import type { ResumePreviewProps } from './shared'
import { formatDate, getTypographyStyles, heading, renderLanguages, renderCertifications, renderProjects, renderCustomSections, renderSummary, fieldFallback } from './shared'
import { DuotoneHeader } from './headers/duotone'

export function DuotoneTemplate({ data, settings }: ResumePreviewProps) {
  const { personalInfo, summary, customSections, experiences, education, skills, languages, certifications, projects } = data
  const primaryColor = settings.primaryColor
  const typo = getTypographyStyles(settings)

  return (
    <div className="h-full bg-white" style={{ fontFamily: typo.fontFamily, lineHeight: typo.lineHeight }}>
      <DuotoneHeader personalInfo={personalInfo} settings={settings} />
      {renderSummary(summary)}
      <div className="grid grid-cols-5 gap-6 p-7">
        <div className="col-span-3 space-y-5">
          {experiences.length > 0 && (
            <div>
              <h2 className="text-sm font-bold text-gray-900 mb-3">{heading(settings.contentLanguage, 'experience')}</h2>
              <div className="space-y-3 text-xs">
                {experiences.map((exp) => (
                  <div key={exp.id}>
                    <div className="flex justify-between items-baseline">
                      <h3 className="font-semibold text-gray-900">{exp.position || fieldFallback(settings.contentLanguage, 'role')}</h3>
                      <span className="text-gray-500 shrink-0 ml-2">{formatDate(exp.startDate, settings.contentLanguage)} - {exp.endDate ? formatDate(exp.endDate, settings.contentLanguage) : fieldFallback(settings.contentLanguage, 'present')}</span>
                    </div>
                    <p style={{ color: primaryColor }}>{exp.company || fieldFallback(settings.contentLanguage, 'company')}</p>
                    {exp.description && <p className="text-gray-500 mt-1 leading-relaxed whitespace-pre-line">{exp.description}</p>}
                  </div>
                ))}
              </div>
            </div>
          )}

          {projects.length > 0 && (
            <div>
              <h2 className="text-sm font-bold text-gray-900 mb-3">{heading(settings.contentLanguage, 'projects')}</h2>
              {renderProjects(projects, primaryColor)}
            </div>
          )}
        </div>

        <div className="col-span-2 space-y-5">
          {education.length > 0 && (
            <div>
              <h2 className="text-sm font-bold text-gray-900 mb-2">{heading(settings.contentLanguage, 'education')}</h2>
              <div className="space-y-2 text-xs">
                {education.map((edu) => (
                  <div key={edu.id}>
                    <p className="font-semibold text-gray-900">{edu.degree || fieldFallback(settings.contentLanguage, 'degree')}</p>
                    <p className="text-gray-500">{edu.institution || fieldFallback(settings.contentLanguage, 'institution')}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {skills.length > 0 && (
            <div>
              <h2 className="text-sm font-bold text-gray-900 mb-2">{heading(settings.contentLanguage, 'skills')}</h2>
              <div className="flex flex-wrap gap-1">
                {skills.map((skill) => (
                  <span key={skill} className="px-2 py-0.5 text-xs rounded-[3px] text-white" style={{ backgroundColor: primaryColor }}>{skill}</span>
                ))}
              </div>
            </div>
          )}

          {languages.length > 0 && (
            <div>
              <h2 className="text-sm font-bold text-gray-900 mb-2">{heading(settings.contentLanguage, 'languages')}</h2>
              {renderLanguages(languages, primaryColor, 'list')}
            </div>
          )}

          {certifications.length > 0 && (
            <div>
              <h2 className="text-sm font-bold text-gray-900 mb-2">{heading(settings.contentLanguage, 'certifications')}</h2>
              {renderCertifications(certifications, primaryColor, settings.contentLanguage)}
            </div>
          )}
        </div>
      </div>
      <div className="px-7 pb-7">{renderCustomSections(customSections, { contentLanguage: settings.contentLanguage })}</div>
    </div>
  )
}
