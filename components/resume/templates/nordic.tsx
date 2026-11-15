import type { ResumePreviewProps, SectionType } from './shared'
import { getTypographyStyles, renderCustomSections, renderOrderedSections, renderSummary } from './shared'
import { renderThemedSection, type SectionTheme } from './themed'
import { NordicHeader } from './headers/nordic'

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
      <NordicHeader personalInfo={personalInfo} settings={settings} />
      {renderSummary(summary, { className: 'mb-8' })}
      {renderOrderedSections(
        sectionOrder,
        (section: SectionType) => renderThemedSection(section, props, theme),
        () => renderCustomSections(customSections, { contentLanguage: settings.contentLanguage }),
      )}
    </div>
  )
}
