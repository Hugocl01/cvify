import type { ResumePreviewProps, SectionType } from './shared'
import { getTypographyStyles, renderContactLinks, renderCustomSections, renderOrderedSections, renderSummary, fieldFallback } from './shared'
import { renderThemedSection, type SectionTheme } from './themed'

/** Airy and light: a thin name, a short accent rule, and section titles that trail off into a hairline. */
export function NordicTemplate(props: ResumePreviewProps) {
  const { data, settings } = props
  const { personalInfo, summary, customSections, sectionOrder } = data
  const primaryColor = settings.primaryColor
  const typo = getTypographyStyles(settings)

  const theme: SectionTheme = {
    accent: primaryColor,
    itemGap: 'space-y-5',
    section: (key, title, children) => (
      <section key={key} className="mb-7">
        <div className="mb-3 flex items-center gap-3">
          <h2 className="text-[10px] font-semibold uppercase tracking-[0.2em]" style={{ color: primaryColor }}>{title}</h2>
          <div className="h-px flex-1 bg-gray-200" />
        </div>
        {children}
      </section>
    ),
  }

  return (
    <div className="h-full bg-white px-11 py-12" style={{ fontFamily: typo.fontFamily, lineHeight: typo.lineHeight, fontSize: typo.fontSize.base }}>
      <header className="mb-9">
        <h1 className="text-[32px] font-light leading-tight tracking-tight text-gray-900">{personalInfo.fullName || fieldFallback(settings.contentLanguage, 'fullName')}</h1>
        <div className="my-3 h-0.5 w-10" style={{ backgroundColor: primaryColor }} />
        <p className="text-sm text-gray-600">{personalInfo.jobTitle || fieldFallback(settings.contentLanguage, 'jobTitle')}</p>
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-gray-500">
          {personalInfo.email && <span>{personalInfo.email}</span>}
          {personalInfo.phone && <span>{personalInfo.phone}</span>}
          {personalInfo.location && <span>{personalInfo.location}</span>}
          {renderContactLinks(personalInfo)}
        </div>
      </header>
      {renderSummary(summary, { className: 'mb-8' })}
      {renderOrderedSections(
        sectionOrder,
        (section: SectionType) => renderThemedSection(section, props, theme),
        () => renderCustomSections(customSections, { contentLanguage: settings.contentLanguage }),
      )}
    </div>
  )
}
