import type { ResumePreviewProps } from './shared'
import { formatDate, getTypographyStyles, heading, renderLanguages, renderCertifications, renderProjects, renderCustomSections, renderSummary, fieldFallback } from './shared'
import { ExecutiveHeader } from './headers/executive'

export function ExecutiveTemplate({ data, settings }: ResumePreviewProps) {
  const { personalInfo, summary, customSections, experiences, education, skills, languages, certifications, projects } = data
  const primaryColor = settings.primaryColor
  const typo = getTypographyStyles(settings)

  return (
    <div className="h-full bg-white" style={{ fontFamily: typo.fontFamily, lineHeight: typo.lineHeight }}>
      {/* Top accent bar */}
      <div className="h-2" style={{ backgroundColor: primaryColor }} />
      
      <div className="p-6">
        <ExecutiveHeader personalInfo={personalInfo} settings={settings} />
        {renderSummary(summary)}
        <div className="grid grid-cols-3 gap-5">
          <div className="col-span-2 space-y-4">
            {experiences.length > 0 && (
              <div>
                <h2 className="text-xs font-bold uppercase tracking-wider text-gray-900 mb-2 pb-1 border-b">{heading(settings.contentLanguage, 'experience')}</h2>
                <div className="space-y-3 text-xs">
                  {experiences.map((exp) => (
                    <div key={exp.id}>
                      <div className="flex justify-between items-baseline">
                        <h3 className="font-semibold text-gray-900">{exp.position}</h3>
                        <span className="text-gray-500">{formatDate(exp.startDate, settings.contentLanguage)} - {exp.endDate ? formatDate(exp.endDate, settings.contentLanguage) : fieldFallback(settings.contentLanguage, 'present')}</span>
                      </div>
                      <p style={{ color: primaryColor }}>{exp.company}</p>
                      {exp.description && <p className="text-gray-500 mt-1 leading-relaxed whitespace-pre-line">{exp.description}</p>}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {education.length > 0 && (
              <div>
                <h2 className="text-xs font-bold uppercase tracking-wider text-gray-900 mb-2 pb-1 border-b">{heading(settings.contentLanguage, 'education')}</h2>
                <div className="space-y-2 text-xs">
                  {education.map((edu) => (
                    <div key={edu.id} className="flex justify-between items-baseline">
                      <div>
                        <span className="font-semibold text-gray-900">{edu.degree}</span>
                        <span className="text-gray-500"> — {edu.institution}</span>
                      </div>
                      <span className="text-gray-500">{formatDate(edu.endDate, settings.contentLanguage) || formatDate(edu.startDate, settings.contentLanguage)}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {projects.length > 0 && (
              <div>
                <h2 className="text-xs font-bold uppercase tracking-wider text-gray-900 mb-2 pb-1 border-b">{heading(settings.contentLanguage, 'projects')}</h2>
                {renderProjects(projects, primaryColor)}
              </div>
            )}
          </div>

          <div className="space-y-4 p-3 rounded" style={{ backgroundColor: primaryColor + '08' }}>
            {skills.length > 0 && (
              <div>
                <h2 className="text-xs font-bold uppercase tracking-wider text-gray-900 mb-2">{heading(settings.contentLanguage, 'skills')}</h2>
                <div className="flex flex-wrap gap-1">
                  {skills.map((skill) => (
                    <span key={skill} className="px-1.5 py-0.5 text-xs rounded bg-white text-gray-700 border">{skill}</span>
                  ))}
                </div>
              </div>
            )}

            {languages.length > 0 && (
              <div>
                <h2 className="text-xs font-bold uppercase tracking-wider text-gray-900 mb-2">{heading(settings.contentLanguage, 'languages')}</h2>
                {renderLanguages(languages, primaryColor, 'list')}
              </div>
            )}

            {certifications.length > 0 && (
              <div>
                <h2 className="text-xs font-bold uppercase tracking-wider text-gray-900 mb-2">{heading(settings.contentLanguage, 'certifications')}</h2>
                {renderCertifications(certifications, primaryColor, settings.contentLanguage)}
              </div>
            )}
          </div>
        </div>
      {renderCustomSections(customSections, { contentLanguage: settings.contentLanguage })}
      </div>
    </div>
  )
}
