import type { ResumePreviewProps } from './shared'
import { formatDate, getTypographyStyles, heading, renderLanguages, renderCertifications, renderCustomSections, renderSummary, fieldFallback} from './shared'
import { Globe } from 'lucide-react'

export function PortfolioTemplate({ data, settings }: ResumePreviewProps) {
  const { personalInfo, summary, customSections, experiences, education, skills, languages, certifications, projects } = data
  const primaryColor = settings.primaryColor
  const typo = getTypographyStyles(settings)

  return (
    <div className="p-8 bg-white h-full" style={{ fontFamily: typo.fontFamily, lineHeight: typo.lineHeight }}>
      <div className="mb-6">
        <h1 className="font-bold text-gray-900" style={{ fontSize: typo.fontSize.heading }}>{personalInfo.fullName || fieldFallback(settings.contentLanguage, 'fullName')}</h1>
        <p style={{ color: primaryColor, fontSize: typo.fontSize.subheading }}>{personalInfo.jobTitle || fieldFallback(settings.contentLanguage, 'jobTitle')}</p>
        <div className="flex flex-wrap gap-3 mt-2 text-xs text-gray-500">
          {personalInfo.email && <span>{personalInfo.email}</span>}
          {personalInfo.website && <span>{personalInfo.website.replace(/^https?:\/\//, '')}</span>}
          {personalInfo.location && <span>{personalInfo.location}</span>}
        </div>
      </div>

      {renderSummary(summary)}
      {projects.length > 0 && (
        <div className="mb-6">
          {/* Kept as "Proyectos Destacados" / "Featured Projects" rather than the shared heading() helper, to preserve this template's stylistic variant */}
          <h2 className="text-sm font-bold text-gray-900 mb-3">{settings.contentLanguage === 'en' ? 'Featured Projects' : 'Proyectos Destacados'}</h2>
          <div className="grid grid-cols-2 gap-3">
            {projects.map((proj) => (
              <div key={proj.id} className="p-3 rounded-lg border" style={{ borderColor: primaryColor + '40' }}>
                <div className="flex items-center gap-2">
                  <p className="font-semibold text-sm text-gray-900">{proj.name}</p>
                  {proj.url && <Globe className="w-3 h-3 text-gray-500" />}
                </div>
                {proj.description && <p className="text-xs text-gray-500 mt-1 whitespace-pre-line">{proj.description}</p>}
                {proj.technologies.length > 0 && (
                  <div className="flex flex-wrap gap-1 mt-2">
                    {proj.technologies.map((tech) => (
                      <span key={tech} className="px-1.5 py-0.5 rounded text-[10px]" style={{ backgroundColor: primaryColor + '15', color: primaryColor }}>
                        {tech}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {experiences.length > 0 && (
        <div className="mb-5">
          <h2 className="text-sm font-bold text-gray-900 mb-3 pb-1 border-b">{heading(settings.contentLanguage, 'experience')}</h2>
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

      <div className="grid grid-cols-2 gap-4">
        {education.length > 0 && (
          <div>
            <h2 className="text-sm font-bold text-gray-900 mb-2">{heading(settings.contentLanguage, 'education')}</h2>
            <div className="space-y-1 text-xs text-gray-600">
              {education.map((edu) => (
                <p key={edu.id}>{edu.degree} — {edu.institution}</p>
              ))}
            </div>
          </div>
        )}
        {skills.length > 0 && (
          <div>
            <h2 className="text-sm font-bold text-gray-900 mb-2">{heading(settings.contentLanguage, 'skills')}</h2>
            <div className="flex flex-wrap gap-1">
              {skills.map((skill) => (
                <span key={skill} className="px-2 py-0.5 text-xs rounded" style={{ backgroundColor: primaryColor + '15', color: primaryColor }}>{skill}</span>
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
      {renderCustomSections(customSections, { contentLanguage: settings.contentLanguage })}
    </div>
  )
}
