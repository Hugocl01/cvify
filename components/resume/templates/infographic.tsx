import { isBuiltinSection } from '@/types/resume'
import type { ResumePreviewProps, SectionType } from './shared'
import { formatDate, getTypographyStyles, heading, renderProjects, renderCustomSections, renderSummary, fieldFallback} from './shared'

const LANGUAGE_LEVEL_PERCENT: Record<string, number> = {
  A1: 16, A2: 33, B1: 50, B2: 66, C1: 83, C2: 100, Nativo: 100,
}


export function InfographicTemplate({ data, settings }: ResumePreviewProps) {
  const { personalInfo, summary, customSections, experiences, education, skills, languages, certifications, projects, sectionOrder } = data
  const primaryColor = settings.primaryColor
  const typo = getTypographyStyles(settings)

  const renderMain = (section: SectionType) => {
    switch (section) {
      case 'experience':
        if (experiences.length === 0) return null
        return (
          <div key={section} className="mb-5">
            <h2 className="text-sm font-semibold text-gray-900 mb-3">{heading(settings.contentLanguage, 'experience')}</h2>
            <div className="space-y-3">
              {experiences.map((exp) => (
                <div key={exp.id}>
                  <div className="flex justify-between items-baseline">
                    <h3 className="font-medium text-sm text-gray-900">{exp.position || fieldFallback(settings.contentLanguage, 'role')}</h3>
                    <span className="text-xs text-gray-500 shrink-0 ml-2">
                      {formatDate(exp.startDate, settings.contentLanguage)} - {exp.endDate ? formatDate(exp.endDate, settings.contentLanguage) : fieldFallback(settings.contentLanguage, 'present')}
                    </span>
                  </div>
                  <p className="text-sm text-gray-600">{exp.company || fieldFallback(settings.contentLanguage, 'company')}</p>
                  {exp.description && <p className="text-xs text-gray-500 mt-1 leading-relaxed whitespace-pre-line">{exp.description}</p>}
                </div>
              ))}
            </div>
          </div>
        )
      case 'education':
        if (education.length === 0) return null
        return (
          <div key={section} className="mb-5">
            <h2 className="text-sm font-semibold text-gray-900 mb-3">{heading(settings.contentLanguage, 'education')}</h2>
            <div className="space-y-2">
              {education.map((edu) => (
                <div key={edu.id} className="flex justify-between items-baseline">
                  <div>
                    <span className="font-medium text-sm text-gray-900">{edu.degree || fieldFallback(settings.contentLanguage, 'degree')}</span>
                    <span className="text-sm text-gray-500"> — {edu.institution || fieldFallback(settings.contentLanguage, 'institution')}</span>
                  </div>
                  <span className="text-xs text-gray-500 shrink-0">{formatDate(edu.endDate, settings.contentLanguage) || formatDate(edu.startDate, settings.contentLanguage)}</span>
                </div>
              ))}
            </div>
          </div>
        )
      case 'projects':
        if (projects.length === 0) return null
        return (
          <div key={section} className="mb-5">
            <h2 className="text-sm font-semibold text-gray-900 mb-3">{heading(settings.contentLanguage, 'projects')}</h2>
            {renderProjects(projects, primaryColor)}
          </div>
        )
      default:
        return null
    }
  }

  return (
    <div className="p-8 bg-white h-full" style={{ fontFamily: typo.fontFamily, lineHeight: typo.lineHeight }}>
      <div className="mb-6 flex items-start gap-4">
        {personalInfo.photo && (
          <div className="w-14 h-14 rounded-lg overflow-hidden shrink-0">
            <img src={personalInfo.photo} alt="" className="w-full h-full object-cover" />
          </div>
        )}
        <div>
          <h1 className="font-bold text-gray-900 balance" style={{ fontSize: typo.fontSize.heading }}>{personalInfo.fullName || fieldFallback(settings.contentLanguage, 'fullName')}</h1>
          <p className="text-gray-600" style={{ fontSize: typo.fontSize.subheading }}>{personalInfo.jobTitle || fieldFallback(settings.contentLanguage, 'jobTitle')}</p>
          <div className="flex flex-wrap gap-x-3 gap-y-1 mt-1.5 text-xs text-gray-500">
            {personalInfo.email && <span>{personalInfo.email}</span>}
            {personalInfo.phone && <span>{personalInfo.phone}</span>}
            {personalInfo.location && <span>{personalInfo.location}</span>}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-6">
        <div className="col-span-2">{renderSummary(summary)}{sectionOrder.filter(isBuiltinSection).map(renderMain)}{renderCustomSections(customSections, { contentLanguage: settings.contentLanguage })}</div>

        <div className="space-y-5">
          {languages.length > 0 && (
            <div>
              <h2 className="text-sm font-semibold text-gray-900 mb-3">{heading(settings.contentLanguage, 'languages')}</h2>
              <div className="space-y-2.5">
                {languages.map((lang) => (
                  <div key={lang.id}>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="font-medium text-gray-800">{lang.name}</span>
                      <span className="text-gray-500">{lang.level}</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-gray-100 overflow-hidden">
                      <div
                        className="h-full rounded-full"
                        style={{ width: `${LANGUAGE_LEVEL_PERCENT[lang.level] ?? 50}%`, backgroundColor: primaryColor }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {skills.length > 0 && (
            <div>
              <h2 className="text-sm font-semibold text-gray-900 mb-3">{heading(settings.contentLanguage, 'skills')}</h2>
              <div className="flex flex-wrap gap-1.5">
                {skills.map((skill, i) => (
                  <span
                    key={skill}
                    className="px-2 py-0.5 rounded text-gray-700 bg-gray-100"
                    style={{ fontSize: i % 3 === 0 ? '12px' : '11px' }}
                  >
                    {skill}
                  </span>
                ))}
              </div>
            </div>
          )}

          {certifications.length > 0 && (
            <div>
              <h2 className="text-sm font-semibold text-gray-900 mb-3">{heading(settings.contentLanguage, 'certifications')}</h2>
              <div className="space-y-2">
                {certifications.map((cert) => (
                  <div key={cert.id} className="flex items-start gap-2 text-xs">
                    <span className="w-2 h-2 rounded-[2px] mt-1 shrink-0" style={{ backgroundColor: primaryColor }} />
                    <div>
                      <p className="font-medium text-gray-800">{cert.name}</p>
                      <p className="text-gray-500">{cert.issuer}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
