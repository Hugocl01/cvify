import type { ResumePreviewProps, SectionType } from './shared'
import { getTypographyStyles, renderContactLinks, renderCustomSections, renderOrderedSections, renderSummary, fieldFallback } from './shared'
import { renderThemedSection, type SectionTheme } from './themed'

/** Each section sits in a soft rounded card on a warm-grey page: friendly and easy to scan. */
export function CardsTemplate(props: ResumePreviewProps) {
  const { data, settings } = props
  const { personalInfo, summary, customSections, sectionOrder } = data
  const primaryColor = settings.primaryColor
  const typo = getTypographyStyles(settings)

  const theme: SectionTheme = {
    accent: primaryColor,
    section: (key, title, children) => (
      <section key={key} className="mb-3.5 rounded-2xl bg-white p-5 shadow-[0_1px_0_rgba(0,0,0,0.04)]">
        <h2 className="mb-3 text-[11px] font-bold uppercase tracking-widest" style={{ color: primaryColor }}>{title}</h2>
        {children}
      </section>
    ),
  }

  return (
    <div className="h-full bg-stone-100 p-7" style={{ fontFamily: typo.fontFamily, lineHeight: typo.lineHeight, fontSize: typo.fontSize.base }}>
      <header className="mb-3.5 flex items-center gap-5 rounded-2xl p-6 text-white" style={{ backgroundColor: primaryColor }}>
        {personalInfo.photo && (
          <img src={personalInfo.photo} alt="" className="size-20 shrink-0 rounded-2xl object-cover" />
        )}
        <div className="min-w-0">
          <h1 className="text-2xl font-bold leading-tight">{personalInfo.fullName || fieldFallback(settings.contentLanguage, 'fullName')}</h1>
          <p className="text-sm opacity-90">{personalInfo.jobTitle || fieldFallback(settings.contentLanguage, 'jobTitle')}</p>
          <div className="mt-2 flex flex-wrap gap-x-3 gap-y-0.5 text-xs opacity-90">
            {personalInfo.email && <span>{personalInfo.email}</span>}
            {personalInfo.phone && <span>{personalInfo.phone}</span>}
            {personalInfo.location && <span>{personalInfo.location}</span>}
            {renderContactLinks(personalInfo)}
          </div>
        </div>
      </header>
      {summary.trim() && <div className="mb-3.5 rounded-2xl bg-white p-5">{renderSummary(summary, { className: '!mb-0' })}</div>}
      {renderOrderedSections(
        sectionOrder,
        (section: SectionType) => renderThemedSection(section, props, theme),
        () => renderCustomSections(customSections, { contentLanguage: settings.contentLanguage }),
      )}
    </div>
  )
}
