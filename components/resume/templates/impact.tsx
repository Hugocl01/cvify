import type { ResumePreviewProps, SectionType } from './shared'
import { getTypographyStyles, renderContactLinks, renderCustomSections, renderOrderedSections, renderSummary, fieldFallback } from './shared'
import { renderThemedSection, type SectionTheme } from './themed'

/** A solid colour header with the name set big, then plain sections marked with an accent square. */
export function ImpactTemplate(props: ResumePreviewProps) {
  const { data, settings } = props
  const { personalInfo, summary, customSections, sectionOrder } = data
  const primaryColor = settings.primaryColor
  const typo = getTypographyStyles(settings)

  const theme: SectionTheme = {
    accent: primaryColor,
    section: (key, title, children) => (
      <section key={key} className="mb-6">
        <h2 className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-gray-900">
          <span className="inline-block size-2" style={{ backgroundColor: primaryColor }} />
          {title}
        </h2>
        {children}
      </section>
    ),
  }

  return (
    <div className="h-full bg-white" style={{ fontFamily: typo.fontFamily, lineHeight: typo.lineHeight, fontSize: typo.fontSize.base }}>
      <header className="flex items-center justify-between gap-6 px-9 py-8 text-white" style={{ backgroundColor: primaryColor }}>
        <div className="min-w-0">
          <h1 className="text-[30px] font-extrabold leading-none tracking-tight">{personalInfo.fullName || fieldFallback(settings.contentLanguage, 'fullName')}</h1>
          <p className="mt-2 text-sm font-medium opacity-90">{personalInfo.jobTitle || fieldFallback(settings.contentLanguage, 'jobTitle')}</p>
          <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs opacity-90">
            {personalInfo.email && <span>{personalInfo.email}</span>}
            {personalInfo.phone && <span>{personalInfo.phone}</span>}
            {personalInfo.location && <span>{personalInfo.location}</span>}
            {renderContactLinks(personalInfo)}
          </div>
        </div>
        {personalInfo.photo && (
          <img src={personalInfo.photo} alt="" className="size-24 shrink-0 rounded-full border-4 border-white/30 object-cover" />
        )}
      </header>
      <div className="px-9 pb-9 pt-7">
        {renderSummary(summary)}
        {renderOrderedSections(
          sectionOrder,
          (section: SectionType) => renderThemedSection(section, props, theme),
          () => renderCustomSections(customSections, { contentLanguage: settings.contentLanguage }),
        )}
      </div>
    </div>
  )
}
