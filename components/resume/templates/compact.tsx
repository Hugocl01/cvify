import type { ResumePreviewProps } from './shared'
import { formatDate, getTypographyStyles, heading, renderLanguages, renderCertifications, renderProjects, renderCustomSections, renderSummary } from './shared'
import { CompactHeader } from './headers/compact'

export function CompactTemplate({ data, settings }: ResumePreviewProps) {
  const { personalInfo, summary, customSections, experiences, education, skills, languages, certifications, projects } = data
  const primaryColor = settings.primaryColor
  const typo = getTypographyStyles(settings)

  return (
    <div className="p-5 bg-white h-full text-xs" style={{ fontFamily: typo.fontFamily, lineHeight: typo.lineHeight }}>
      <CompactHeader personalInfo={personalInfo} settings={settings} />
      {renderSummary(summary)}
      <div className="grid grid-cols-3 gap-4">
        <div className="col-span-2 space-y-3">
          {experiences.length > 0 && (
            <div>
              <h2 className="font-bold uppercase text-gray-900 mb-2">{heading(settings.contentLanguage, 'experience')}</h2>
              <div className="space-y-2">
                {experiences.map((exp) => (
                  <div key={exp.id}>
                    <div className="flex justify-between">
                      <span className="font-semibold text-gray-900">{exp.position}</span>
                      <span className="text-gray-500">{formatDate(exp.startDate, settings.contentLanguage)} - {exp.endDate ? formatDate(exp.endDate, settings.contentLanguage) : 'Actual'}</span>
                    </div>
                    <p className="text-gray-600">{exp.company}</p>
                    {exp.description && <p className="text-gray-500 mt-0.5 leading-relaxed whitespace-pre-line">{exp.description}</p>}
                  </div>
                ))}
              </div>
            </div>
          )}

          {education.length > 0 && (
            <div>
              <h2 className="font-bold uppercase text-gray-900 mb-2">{heading(settings.contentLanguage, 'education')}</h2>
              <div className="space-y-1.5">
                {education.map((edu) => (
                  <div key={edu.id} className="flex justify-between">
                    <div>
                      <span className="font-semibold text-gray-900">{edu.degree}</span>
                      <span className="text-gray-500"> — {edu.institution}</span>
                    </div>
                    <span className="text-gray-500 shrink-0">{formatDate(edu.endDate, settings.contentLanguage) || formatDate(edu.startDate, settings.contentLanguage)}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {projects.length > 0 && (
            <div>
              <h2 className="font-bold uppercase text-gray-900 mb-2">{heading(settings.contentLanguage, 'projects')}</h2>
              {renderProjects(projects, primaryColor)}
            </div>
          )}
        </div>

        <div className="space-y-3">
          {skills.length > 0 && (
            <div>
              <h2 className="font-bold uppercase text-gray-900 mb-2">{heading(settings.contentLanguage, 'skills')}</h2>
              <div className="flex flex-wrap gap-1">
                {skills.map((skill) => (
                  <span key={skill} className="px-1.5 py-0.5 rounded bg-gray-100 text-gray-700">{skill}</span>
                ))}
              </div>
            </div>
          )}

          {languages.length > 0 && (
            <div>
              <h2 className="font-bold uppercase text-gray-900 mb-2">{heading(settings.contentLanguage, 'languages')}</h2>
              {renderLanguages(languages, primaryColor, 'list')}
            </div>
          )}

          {certifications.length > 0 && (
            <div>
              <h2 className="font-bold uppercase text-gray-900 mb-2">{heading(settings.contentLanguage, 'certifications')}</h2>
              {renderCertifications(certifications, primaryColor, settings.contentLanguage)}
            </div>
          )}
        </div>
      </div>
      {renderCustomSections(customSections, { contentLanguage: settings.contentLanguage })}
    </div>
  )
}
