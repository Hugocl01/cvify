import type { ResumePreviewProps, SectionType } from './shared'
import { getTypographyStyles, renderCustomSections, renderOrderedSections, renderSummary } from './shared'
import { renderThemedSection, type SectionTheme } from './themed'
import { ImpactHeader } from './headers/impact'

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
      <ImpactHeader personalInfo={personalInfo} settings={settings} />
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
