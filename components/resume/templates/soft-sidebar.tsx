import type { ResumePreviewProps, SectionType } from './shared'
import { getTypographyStyles, heading, renderContactLinks, renderCustomSections, renderLanguages, renderOrderedSections, renderSummary, fieldFallback } from './shared'
import { renderThemedSection, type SectionTheme } from './themed'

const SIDEBAR_SECTIONS: readonly SectionType[] = ['skills', 'languages']

/** A light, tinted sidebar for contact details, skills and languages; the story goes in the wide column. */
export function SoftSidebarTemplate(props: ResumePreviewProps) {
  const { data, settings } = props
  const { personalInfo, summary, customSections, sectionOrder, skills, languages } = data
  const primaryColor = settings.primaryColor
  const lang = settings.contentLanguage
  const typo = getTypographyStyles(settings)

  const mainTheme: SectionTheme = {
    accent: primaryColor,
    section: (key, title, children) => (
      <section key={key} className="mb-6">
        <h2 className="mb-2.5 border-b pb-1 text-xs font-bold uppercase tracking-wider text-gray-900" style={{ borderColor: `${primaryColor}55` }}>{title}</h2>
        {children}
      </section>
    ),
  }
  const sideHeading = (title: string) => (
    <h2 className="mb-2 text-[10px] font-bold uppercase tracking-[0.18em]" style={{ color: primaryColor }}>{title}</h2>
  )

  return (
    <div className="flex h-full bg-white" style={{ fontFamily: typo.fontFamily, lineHeight: typo.lineHeight, fontSize: typo.fontSize.base }}>
      <aside className="w-[32%] shrink-0 px-6 py-9" style={{ backgroundColor: `${primaryColor}12` }}>
        {personalInfo.photo && (
          <img src={personalInfo.photo} alt="" className="mx-auto mb-5 size-28 rounded-full object-cover" />
        )}
        <div className="mb-6">
          {sideHeading(heading(lang, 'contact'))}
          <div className="space-y-1.5 break-words text-xs text-gray-700">
            {personalInfo.email && <p>{personalInfo.email}</p>}
            {personalInfo.phone && <p>{personalInfo.phone}</p>}
            {personalInfo.location && <p>{personalInfo.location}</p>}
            <div className="space-y-1.5 text-gray-700">{renderContactLinks(personalInfo)}</div>
          </div>
        </div>
        {skills.length > 0 && (
          <div className="mb-6">
            {sideHeading(heading(lang, 'skills'))}
            <ul className="space-y-1 text-xs text-gray-700">
              {skills.map((skill) => <li key={skill}>{skill}</li>)}
            </ul>
          </div>
        )}
        {languages.length > 0 && (
          <div>
            {sideHeading(heading(lang, 'languages'))}
            {renderLanguages(languages, primaryColor, 'list')}
          </div>
        )}
      </aside>
      <div className="flex-1 px-8 py-9">
        <h1 className="text-[28px] font-bold leading-tight text-gray-900">{personalInfo.fullName || fieldFallback(lang, 'fullName')}</h1>
        <p className="mb-5 mt-1 text-sm font-medium" style={{ color: primaryColor }}>{personalInfo.jobTitle || fieldFallback(lang, 'jobTitle')}</p>
        {renderSummary(summary)}
        {renderOrderedSections(
          sectionOrder,
          (section: SectionType) => renderThemedSection(section, props, mainTheme, SIDEBAR_SECTIONS),
          () => renderCustomSections(customSections, { contentLanguage: lang }),
        )}
      </div>
    </div>
  )
}
