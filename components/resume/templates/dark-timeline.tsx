import type { ResumePreviewProps } from './shared'
import { formatDate, getTypographyStyles, heading, renderCustomSections, renderSummary, fieldFallback} from './shared'

export function DarkTimelineTemplate({ data, settings }: ResumePreviewProps) {
  const { personalInfo, summary, customSections, experiences, education, skills, languages, certifications, projects } = data
  const primaryColor = settings.primaryColor
  const typo = getTypographyStyles(settings)

  return (
    <div className="p-8 bg-gray-950 h-full text-gray-300" style={{ fontFamily: typo.fontFamily, lineHeight: typo.lineHeight }}>
      <div className="mb-6">
        <h1 className="text-xl font-bold text-white">{personalInfo.fullName || fieldFallback(settings.contentLanguage, 'fullName')}</h1>
        <p style={{ color: primaryColor }}>{personalInfo.jobTitle || fieldFallback(settings.contentLanguage, 'jobTitle')}</p>
        <div className="flex flex-wrap gap-3 mt-2 text-xs text-gray-500">
          {personalInfo.email && <span>{personalInfo.email}</span>}
          {personalInfo.phone && <span>{personalInfo.phone}</span>}
          {personalInfo.location && <span>{personalInfo.location}</span>}
        </div>
      </div>

      {renderSummary(summary, { dark: true })}
      <div className="relative">
        <div className="absolute left-2 top-0 bottom-0 w-0.5" style={{ backgroundColor: primaryColor + '40' }} />

        {experiences.length > 0 && (
          <div className="mb-6">
            <h2 className="text-sm font-bold text-white mb-3 pl-6">{heading(settings.contentLanguage, 'experience')}</h2>
            <div className="space-y-4">
              {experiences.map((exp) => (
                <div key={exp.id} className="relative pl-6">
                  <div className="absolute left-0 top-1 w-4 h-4 rounded-full border-2 bg-gray-950" style={{ borderColor: primaryColor }} />
                  <div className="text-xs">
                    <div className="flex justify-between items-baseline">
                      <h3 className="font-semibold text-gray-100">{exp.position}</h3>
                      <span className="text-gray-500">{formatDate(exp.startDate, settings.contentLanguage)} - {exp.endDate ? formatDate(exp.endDate, settings.contentLanguage) : fieldFallback(settings.contentLanguage, 'present')}</span>
                    </div>
                    <p style={{ color: primaryColor }}>{exp.company}</p>
                    {exp.description && <p className="text-gray-400 mt-1 leading-relaxed whitespace-pre-line">{exp.description}</p>}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {education.length > 0 && (
          <div className="mb-6">
            <h2 className="text-sm font-bold text-white mb-3 pl-6">{heading(settings.contentLanguage, 'education')}</h2>
            <div className="space-y-4">
              {education.map((edu) => (
                <div key={edu.id} className="relative pl-6">
                  <div className="absolute left-0 top-1 w-4 h-4 rounded-full border-2 bg-gray-950" style={{ borderColor: primaryColor }} />
                  <div className="text-xs">
                    <h3 className="font-semibold text-gray-100">{edu.degree}</h3>
                    <p style={{ color: primaryColor }}>{edu.institution}</p>
                    <p className="text-gray-500">{formatDate(edu.startDate, settings.contentLanguage)} - {edu.endDate ? formatDate(edu.endDate, settings.contentLanguage) : fieldFallback(settings.contentLanguage, 'present')}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 gap-4 mt-4">
        {skills.length > 0 && (
          <div>
            <h2 className="text-sm font-bold text-white mb-2">{heading(settings.contentLanguage, 'skills')}</h2>
            <div className="flex flex-wrap gap-1">
              {skills.map((skill) => (
                <span key={skill} className="px-2 py-0.5 text-xs rounded bg-white/10 text-gray-200">{skill}</span>
              ))}
            </div>
          </div>
        )}
        {languages.length > 0 && (
          <div>
            <h2 className="text-sm font-bold text-white mb-2">{heading(settings.contentLanguage, 'languages')}</h2>
            <div className="space-y-1 text-xs text-gray-300">
              {languages.map((lang) => (
                <p key={lang.id}>{lang.name} - {lang.level}</p>
              ))}
            </div>
          </div>
        )}
        {certifications.length > 0 && (
          <div>
            <h2 className="text-sm font-bold text-white mb-2">{heading(settings.contentLanguage, 'certifications')}</h2>
            <div className="space-y-2 text-xs">
              {certifications.map((cert) => (
                <div key={cert.id}>
                  <p className="font-medium text-gray-100">{cert.name}</p>
                  <p className="text-gray-500">
                    {cert.issuer}{cert.date && ` • ${formatDate(cert.date, settings.contentLanguage)}`}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
        {projects.length > 0 && (
          <div className="col-span-2">
            <h2 className="text-sm font-bold text-white mb-2">{heading(settings.contentLanguage, 'projects')}</h2>
            <div className="space-y-3 text-xs">
              {projects.map((proj) => (
                <div key={proj.id}>
                  <p className="font-medium text-gray-100">{proj.name}</p>
                  {proj.description && (
                    <p className="text-gray-400 mt-0.5 leading-relaxed whitespace-pre-line">{proj.description}</p>
                  )}
                  {proj.technologies.length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-1">
                      {proj.technologies.map((tech) => (
                        <span key={tech} className="px-1.5 py-0.5 rounded bg-white/10 text-gray-300 text-[10px]">{tech}</span>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
      {renderCustomSections(customSections, { dark: true, contentLanguage: settings.contentLanguage })}
    </div>
  )
}
