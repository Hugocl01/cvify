import type { ResumePreviewProps } from './shared'
import { formatDate, getTypographyStyles, heading, renderLanguages, renderCertifications, renderProjects, renderCustomSections, renderSummary, fieldFallback} from './shared'

export function CreativeTemplate({ data, settings }: ResumePreviewProps) {
  const { personalInfo, summary, customSections, experiences, education, skills, languages, certifications, projects } = data
  const primaryColor = settings.primaryColor
  const typo = getTypographyStyles(settings)

  return (
    <div className="h-full bg-white overflow-hidden" style={{ fontFamily: typo.fontFamily, lineHeight: typo.lineHeight }}>
      {/* Decorative header */}
      <div className="relative h-24" style={{ backgroundColor: primaryColor }}>
        <div className="absolute -bottom-6 left-6">
          {personalInfo.photo ? (
            <div className="w-20 h-20 rounded-lg overflow-hidden border-4 border-white shadow-lg">
              <img src={personalInfo.photo} alt="" className="w-full h-full object-cover" />
            </div>
          ) : (
            <div className="w-20 h-20 rounded-lg bg-white border-4 border-white shadow-lg flex items-center justify-center text-2xl font-bold" style={{ color: primaryColor }}>
              {personalInfo.fullName?.charAt(0) || 'CV'}
            </div>
          )}
        </div>
      </div>

      <div className="pt-10 px-6 pb-6">
        <div className="mb-4">
          <h1 className="text-xl font-bold text-gray-900">{personalInfo.fullName || fieldFallback(settings.contentLanguage, 'fullName')}</h1>
          <p className="text-sm" style={{ color: primaryColor }}>{personalInfo.jobTitle || fieldFallback(settings.contentLanguage, 'jobTitle')}</p>
          <div className="flex flex-wrap gap-3 mt-2 text-xs text-gray-500">
            {personalInfo.email && <span>{personalInfo.email}</span>}
            {personalInfo.phone && <span>{personalInfo.phone}</span>}
            {personalInfo.location && <span>{personalInfo.location}</span>}
          </div>
        </div>

        {renderSummary(summary)}
        <div className="grid grid-cols-5 gap-4">
          <div className="col-span-3 space-y-4">
            {experiences.length > 0 && (
              <div>
                <h2 className="text-sm font-bold text-gray-900 mb-2 flex items-center gap-2">
                  <span className="w-6 h-0.5 rounded" style={{ backgroundColor: primaryColor }} />
                  {heading(settings.contentLanguage, 'experience')}
                </h2>
                <div className="space-y-3 text-xs">
                  {experiences.map((exp) => (
                    <div key={exp.id} className="p-3 rounded-lg bg-gray-50">
                      <div className="flex justify-between items-baseline mb-1">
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

            {projects.length > 0 && (
              <div>
                <h2 className="text-sm font-bold text-gray-900 mb-2 flex items-center gap-2">
                  <span className="w-6 h-0.5 rounded" style={{ backgroundColor: primaryColor }} />
                  {heading(settings.contentLanguage, 'projects')}
                </h2>
                {renderProjects(projects, primaryColor)}
              </div>
            )}
          </div>

          <div className="col-span-2 space-y-4">
            {education.length > 0 && (
              <div>
                <h2 className="text-sm font-bold text-gray-900 mb-2">{heading(settings.contentLanguage, 'education')}</h2>
                <div className="space-y-2 text-xs">
                  {education.map((edu) => (
                    <div key={edu.id} className="p-2 rounded" style={{ backgroundColor: primaryColor + '10' }}>
                      <h3 className="font-semibold text-gray-900">{edu.degree}</h3>
                      <p className="text-gray-600">{edu.institution}</p>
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
                    <span key={skill} className="px-2 py-0.5 text-xs rounded-full text-white" style={{ backgroundColor: primaryColor }}>{skill}</span>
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
        {renderCustomSections(customSections, { contentLanguage: settings.contentLanguage })}
      </div>
    </div>
  )
}
