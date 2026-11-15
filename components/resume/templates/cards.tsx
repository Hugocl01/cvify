import type { ResumePreviewProps, SectionType } from './shared'
import { getTypographyStyles, renderCustomSections, renderOrderedSections, renderSummary } from './shared'
import { renderThemedSection, type SectionTheme } from './themed'
import { CardsHeader } from './headers/cards'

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
      <CardsHeader personalInfo={personalInfo} settings={settings} />
      {summary.trim() && <div className="mb-3.5 rounded-2xl bg-white p-5">{renderSummary(summary, { className: '!mb-0' })}</div>}
      {renderOrderedSections(
        sectionOrder,
        (section: SectionType) => renderThemedSection(section, props, theme),
        () => renderCustomSections(customSections, { contentLanguage: settings.contentLanguage }),
      )}
    </div>
  )
}
