import type { ResumePreviewProps } from './shared'
import { formatDate, getTypographyStyles, heading, renderProjects, renderCustomSections, renderSummary, fieldFallback} from './shared'

export function ModernTemplate({ data, settings }: ResumePreviewProps) {
  const { personalInfo, summary, customSections, experiences, education, skills, languages, certifications, projects } = data
  const primaryColor = settings.primaryColor
  const typo = getTypographyStyles(settings)

  return (
    <div className="h-full flex bg-white" style={{ fontFamily: typo.fontFamily, lineHeight: typo.lineHeight }}>
      {/* Sidebar */}
      <div className="w-1/3 text-white p-5" style={{ backgroundColor: primaryColor }}>
        {personalInfo.photo && (
          <div className="w-20 h-20 rounded-full overflow-hidden mx-auto mb-4 border-2 border-white/30">
            <img src={personalInfo.photo} alt="" className="w-full h-full object-cover" />
          </div>
        )}
        
        <div className="space-y-4 text-xs">
          <div>
            <h3 className="font-bold uppercase tracking-wider text-white/70 mb-2">{heading(settings.contentLanguage, 'contact')}</h3>
            <div className="space-y-1 text-white/90">
              {personalInfo.email && <p>{personalInfo.email}</p>}
              {personalInfo.phone && <p>{personalInfo.phone}</p>}
              {personalInfo.location && <p>{personalInfo.location}</p>}
              {personalInfo.website && <p>{personalInfo.website.replace(/^https?:\/\//, '')}</p>}
              {personalInfo.linkedin && <p>{personalInfo.linkedin}</p>}
            </div>
          </div>

          {skills.length > 0 && (
            <div>
              <h3 className="font-bold uppercase tracking-wider text-white/70 mb-2">{heading(settings.contentLanguage, 'skills')}</h3>
              <div className="flex flex-wrap gap-1">
                {skills.map((skill) => (
                  <span key={skill} className="px-2 py-0.5 rounded bg-white/20 text-white">{skill}</span>
                ))}
              </div>
            </div>
          )}

          {languages.length > 0 && (
            <div>
              <h3 className="font-bold uppercase tracking-wider text-white/70 mb-2">{heading(settings.contentLanguage, 'languages')}</h3>
              <div className="space-y-1 text-white/90">
                {languages.map((lang) => (
                  <p key={lang.id}>{lang.name} - {lang.level}</p>
                ))}
              </div>
            </div>
          )}

          {certifications.length > 0 && (
            <div>
              <h3 className="font-bold uppercase tracking-wider text-white/70 mb-2">{heading(settings.contentLanguage, 'certifications')}</h3>
              <div className="space-y-2 text-white/90">
                {certifications.map((cert) => (
                  <div key={cert.id}>
                    <p className="font-medium">{cert.name}</p>
                    <p className="text-white/60">{cert.issuer}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 p-6">
        <h1 className="text-xl font-bold text-gray-900">{personalInfo.fullName || fieldFallback(settings.contentLanguage, 'fullName')}</h1>
        <p className="text-sm mb-4" style={{ color: primaryColor }}>{personalInfo.jobTitle || fieldFallback(settings.contentLanguage, 'jobTitle')}</p>

        {renderSummary(summary)}
        {experiences.length > 0 && (
          <div className="mb-5">
            <h2 className="text-sm font-bold uppercase tracking-wider text-gray-900 mb-3 pb-1 border-b">{heading(settings.contentLanguage, 'experience')}</h2>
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
          <div className="mb-5">
            <h2 className="text-sm font-bold uppercase tracking-wider text-gray-900 mb-3 pb-1 border-b">{heading(settings.contentLanguage, 'education')}</h2>
            <div className="space-y-2 text-xs">
              {education.map((edu) => (
                <div key={edu.id}>
                  <div className="flex justify-between items-baseline">
                    <h3 className="font-semibold text-gray-900">{edu.degree}</h3>
                    <span className="text-gray-500">{formatDate(edu.endDate, settings.contentLanguage) || formatDate(edu.startDate, settings.contentLanguage)}</span>
                  </div>
                  <p style={{ color: primaryColor }}>{edu.institution}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {projects.length > 0 && (
          <div>
            <h2 className="text-sm font-bold uppercase tracking-wider text-gray-900 mb-3 pb-1 border-b">{heading(settings.contentLanguage, 'projects')}</h2>
            {renderProjects(projects, primaryColor)}
          </div>
        )}
        {renderCustomSections(customSections, { contentLanguage: settings.contentLanguage })}
      </div>
    </div>
  )
}
