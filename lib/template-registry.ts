import type { TemplateType } from '@/types/resume'

/**
 * Single source of truth for the template ids and the order they're shown
 * in — used by both the in-editor template picker (settings-panel.tsx) and
 * the template gallery (app/[locale]/templates). Names/descriptions are
 * translated (see messages/{es,en}.json → editor.settings.templates.*).
 */
export const TEMPLATE_IDS: TemplateType[] = [
  'linkedin', 'minimal', 'professional', 'compact', 'modern', 'elegant', 'timeline', 'creative',
  'classic', 'executive', 'editorial', 'developer', 'infographic', 'duotone', 'ats-basic', 'ats-plus',
  'monochrome', 'ats-compact', 'swiss', 'dark-sidebar', 'photo-banner', 'editorial-columns', 'dark-timeline', 'portfolio',
  'nordic', 'impact', 'soft-sidebar', 'cards',
]

/**
 * Templates whose entire page is a dark background, where `primaryColor` is
 * only ever used as light text on dark (never as text on a white surface).
 * `dark-sidebar` is deliberately excluded: it mixes a dark sidebar with a
 * white main content area, and uses `primaryColor` as text in both, so the
 * usual "is this color legible on white" check still applies there.
 */
export const FULLY_DARK_TEMPLATES: ReadonlySet<TemplateType> = new Set(['developer', 'dark-timeline'])

export const TEMPLATE_COUNT = TEMPLATE_IDS.length

/**
 * Broad professional fields, used to filter the template gallery. A
 * template can fit more than one — these are a starting suggestion based on
 * each template's visual style (dense vs. spacious, playful vs. severe),
 * not a hard rule about who "may" use a given template.
 */
export type ProfessionCategory = 'tech' | 'design' | 'business' | 'marketing' | 'legal' | 'education' | 'healthcare' | 'sales'

export const PROFESSION_CATEGORIES: ProfessionCategory[] = [
  'tech', 'design', 'business', 'marketing', 'legal', 'education', 'healthcare', 'sales',
]

/**
 * Templates whose main content genuinely spans multiple columns (a sidebar
 * holding contact/skills separate from experience, a `columns-2` text
 * reflow, or an experience section split across a grid) or leans on a
 * skill-level chart. Verified against each template's own source, not
 * guessed from its name — this is exactly the layout shape ATS parsers
 * struggle with (see the "Consejos ATS" tips in resume-analysis.ts): a
 * linear left-to-right, top-to-bottom text extraction interleaves side-by-
 * side columns into a scrambled reading order.
 */
export const ATS_RISK_TEMPLATES: ReadonlySet<TemplateType> = new Set([
  'modern', // sidebar (contact/skills) + main column
  'dark-sidebar', // same sidebar layout
  'executive', // grid-cols-3 body
  'editorial-columns', // columns-2 text reflow across every section
  'infographic', // grid-cols-3 + skill-level bars
  'duotone', // experience in a 3/5-width grid column
  'creative', // experience in a 3/5-width grid column
  'soft-sidebar', // sidebar (contact/skills/languages) + main column
])

export const TEMPLATE_PROFESSIONS: Record<TemplateType, ProfessionCategory[]> = {
  linkedin: ['business', 'sales'],
  minimal: ['tech', 'business'],
  professional: ['business', 'legal', 'healthcare'],
  compact: ['business', 'healthcare', 'education', 'sales'],
  modern: ['marketing', 'sales', 'tech'],
  elegant: ['legal', 'education', 'business'],
  timeline: ['education', 'business', 'healthcare'],
  creative: ['design', 'marketing'],
  classic: ['legal', 'education', 'business'],
  executive: ['business', 'legal'],
  editorial: ['marketing', 'design'],
  developer: ['tech'],
  infographic: ['marketing', 'design'],
  duotone: ['design', 'marketing'],
  'ats-basic': ['legal', 'healthcare', 'business'],
  'ats-plus': ['business', 'tech', 'healthcare'],
  monochrome: ['legal', 'business', 'education'],
  'ats-compact': ['tech', 'business'],
  swiss: ['design', 'tech'],
  'dark-sidebar': ['tech', 'design'],
  'photo-banner': ['marketing', 'sales', 'design'],
  'editorial-columns': ['education', 'marketing'],
  'dark-timeline': ['tech', 'design'],
  portfolio: ['design', 'tech'],
  nordic: ['design', 'tech', 'education'],
  impact: ['sales', 'marketing', 'business'],
  'soft-sidebar': ['business', 'healthcare', 'education', 'marketing'],
  cards: ['design', 'marketing', 'tech'],
}
