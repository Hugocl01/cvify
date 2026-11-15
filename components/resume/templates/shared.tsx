'use client'

import { Fragment, type ReactNode } from 'react'
import { Globe } from 'lucide-react'
import { safeHref } from '@/lib/sanitize'
import type { ContentLanguage, PersonalInfo, ResumeData, ResumeSettings, SectionOrderItem, SectionType } from '@/types/resume'

export type { SectionType }

// lucide-react 1.x dropped its brand icons; this is the glyph 0.x shipped as `Linkedin`.
function Linkedin({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
      <rect width="4" height="12" x="2" y="9" />
      <circle cx="4" cy="4" r="2" />
    </svg>
  )
}

/**
 * Section headings rendered inside the CV itself. These are the document's own
 * content, not app chrome, so they follow `settings.contentLanguage` rather than
 * the site's UI locale (see types/resume.ts) — a Spanish speaker using the English
 * interface can still want their CV in Spanish.
 */
export const SECTION_HEADINGS: Record<ContentLanguage, Record<SectionType, string> & { contact: string }> = {
  es: {
    experience: 'Experiencia',
    education: 'Educación',
    skills: 'Habilidades',
    languages: 'Idiomas',
    certifications: 'Certificaciones',
    projects: 'Proyectos',
    contact: 'Contacto',
  },
  en: {
    experience: 'Experience',
    education: 'Education',
    skills: 'Skills',
    languages: 'Languages',
    certifications: 'Certifications',
    projects: 'Projects',
    contact: 'Contact',
  },
}

export function heading(contentLanguage: ContentLanguage, key: keyof typeof SECTION_HEADINGS['es']): string {
  return SECTION_HEADINGS[contentLanguage][key]
}

/** Fallback placeholder text shown for an empty field, in the CV's own content language. */
export const FIELD_FALLBACKS: Record<
  ContentLanguage,
  { degree: string; institution: string; role: string; company: string; present: string; fullName: string; jobTitle: string }
> = {
  es: { degree: 'Título', institution: 'Institución', role: 'Cargo', company: 'Empresa', present: 'Presente', fullName: 'Tu Nombre', jobTitle: 'Tu Cargo' },
  en: { degree: 'Degree', institution: 'Institution', role: 'Role', company: 'Company', present: 'Present', fullName: 'Your Name', jobTitle: 'Your Title' },
}

export function fieldFallback(contentLanguage: ContentLanguage, key: keyof typeof FIELD_FALLBACKS['es']): string {
  return FIELD_FALLBACKS[contentLanguage][key]
}

export interface ResumePreviewProps {
  data: ResumeData
  settings: ResumeSettings
  /** Bumped by the parent to request an auto-fit-to-one-page pass */
  fitNonce?: number
  onFit?: (settings: Partial<ResumeSettings>) => void
}

/**
 * What a template's masthead (name, title, contact line, photo…) needs. A template defines its masthead once,
 * under ./headers, and both its CV and its cover letter render it — so the two documents of a template can't drift apart.
 */
export interface TemplateHeaderProps {
  personalInfo: PersonalInfo
  settings: ResumeSettings
}

export const PAGE_WIDTH_PX = 794
export const PAGE_HEIGHT_PX = 1123

const DATE_LOCALES: Record<ContentLanguage, string> = { es: 'es-ES', en: 'en-US' }

export function formatDate(dateString: string, contentLanguage: ContentLanguage = 'es'): string {
  if (!dateString) return ''
  // dateString is a month input value: "YYYY-MM". Build the date from local parts so
  // it doesn't get parsed as UTC (which shifts to the previous month in negative timezones).
  const [year, month] = dateString.split('-').map(Number)
  if (!year || !month) return ''
  const date = new Date(year, month - 1, 1)
  return date.toLocaleDateString(DATE_LOCALES[contentLanguage], { month: 'short', year: 'numeric' })
}

export const FONT_FAMILY_STACKS: Record<ResumeSettings['fontFamily'], string> = {
  sans: 'Inter, system-ui, sans-serif',
  serif: 'Lora, Georgia, serif',
  mono: '"IBM Plex Mono", ui-monospace, monospace',
  editorial: '"Playfair Display", Georgia, serif',
  rounded: 'Quicksand, system-ui, sans-serif',
  display: 'Outfit, system-ui, sans-serif',
}

const BASE_FONT_SIZES = { base: 12, heading: 20, subheading: 14 }

export function getTypographyStyles(settings: ResumeSettings) {
  const scale = settings.fontScale / 100

  return {
    fontFamily: FONT_FAMILY_STACKS[settings.fontFamily],
    fontSize: {
      base: `${(BASE_FONT_SIZES.base * scale).toFixed(1)}px`,
      heading: `${(BASE_FONT_SIZES.heading * scale).toFixed(1)}px`,
      subheading: `${(BASE_FONT_SIZES.subheading * scale).toFixed(1)}px`,
    },
    lineHeight: settings.lineHeight,
  }
}

// Shared section renderers that all templates can use
export function renderLanguages(languages: ResumeData['languages'], primaryColor: string, style: 'inline' | 'list' = 'inline') {
  if (languages.length === 0) return null
  
  if (style === 'inline') {
    return (
      <div className="flex flex-wrap gap-2">
        {languages.map((lang) => (
          <span key={lang.id} className="text-xs">
            <span className="font-medium text-gray-800">{lang.name}</span>
            <span className="text-gray-500 ml-1">({lang.level})</span>
          </span>
        ))}
      </div>
    )
  }
  
  return (
    <div className="space-y-1">
      {languages.map((lang) => (
        <div key={lang.id} className="flex justify-between text-xs">
          <span className="font-medium text-gray-800">{lang.name}</span>
          <span className="text-gray-500">{lang.level}</span>
        </div>
      ))}
    </div>
  )
}

export function renderCertifications(
  certifications: ResumeData['certifications'],
  _primaryColor: string,
  contentLanguage: ContentLanguage = 'es',
) {
  if (certifications.length === 0) return null

  return (
    <div className="space-y-2">
      {certifications.map((cert) => (
        <div key={cert.id} className="text-xs">
          <div className="font-medium text-gray-800">{cert.name}</div>
          <div className="text-gray-500">
            {cert.issuer} {cert.date && `• ${formatDate(cert.date, contentLanguage)}`}
          </div>
        </div>
      ))}
    </div>
  )
}

export function renderProjects(projects: ResumeData['projects'], primaryColor: string) {
  if (projects.length === 0) return null
  
  return (
    <div className="space-y-3">
      {projects.map((proj) => (
        <div key={proj.id} className="text-xs">
          <div className="flex items-center gap-2">
            <span className="font-medium text-gray-800">{proj.name}</span>
            {safeHref(proj.url) && (
              <a href={safeHref(proj.url)} target="_blank" rel="noopener noreferrer" aria-label={proj.url.replace(/^https?:\/\//, '')} className="text-gray-500 hover:text-gray-600">
                <Globe className="w-3 h-3" />
              </a>
            )}
          </div>
          {proj.description && (
            <p className="text-gray-500 mt-0.5 leading-relaxed whitespace-pre-line">{proj.description}</p>
          )}
          {proj.technologies.length > 0 && (
            <div className="flex flex-wrap gap-1 mt-1">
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
  )
}

export function renderContactLinks(personalInfo: ResumeData['personalInfo']) {
  return (
    <>
      {personalInfo.website && (
        <span className="flex items-center gap-1">
          <Globe className="w-3 h-3" />
          {personalInfo.website.replace(/^https?:\/\//, '')}
        </span>
      )}
      {personalInfo.linkedin && (
        <span className="flex items-center gap-1">
          <Linkedin className="w-3 h-3" />
          {personalInfo.linkedin.replace(/^https?:\/\//, '').replace('linkedin.com/in/', '')}
        </span>
      )}
    </>
  )
}

// User-defined sections, rendered after the built-in ones in every template
export function renderCustomSections(
  sections: ResumeData['customSections'],
  opts: { dark?: boolean; center?: boolean; contentLanguage?: ContentLanguage } = {},
) {
  const contentLanguage = opts.contentLanguage ?? 'es'
  const visible = sections.filter(
    (s) => s.title.trim() || s.items.some((i) => i.title.trim() || i.subtitle.trim() || i.description.trim()),
  )
  if (visible.length === 0) return null

  const headingClass = opts.dark ? 'text-white' : 'text-gray-900'
  const strong = opts.dark ? 'text-gray-100' : 'text-gray-800'
  const sub = opts.dark ? 'text-gray-400' : 'text-gray-500'
  const body = opts.dark ? 'text-gray-300' : 'text-gray-600'
  const untitled = contentLanguage === 'en' ? 'Section' : 'Sección'

  return (
    <>
      {visible.map((section) => (
        <div key={section.id} className={`mb-5 ${opts.center ? 'text-center' : ''}`}>
          <h2 className={`text-sm font-semibold ${headingClass} mb-3`}>{section.title || untitled}</h2>
          <div className="space-y-3">
            {section.items
              .filter((i) => i.title.trim() || i.subtitle.trim() || i.description.trim())
              .map((item) => (
                <div key={item.id} className="text-xs">
                  <div className={`flex ${opts.center ? 'justify-center gap-2' : 'justify-between'} items-baseline`}>
                    <span className={`font-medium ${strong}`}>{item.title}</span>
                    {item.date && <span className={`${sub} shrink-0 ml-2`}>{formatDate(item.date, contentLanguage)}</span>}
                  </div>
                  {item.subtitle && <p className={sub}>{item.subtitle}</p>}
                  {item.description && (
                    <p className={`${body} mt-0.5 leading-relaxed whitespace-pre-line`}>{item.description}</p>
                  )}
                </div>
              ))}
          </div>
        </div>
      ))}
    </>
  )
}

// Professional summary block shown near the top of every template
export function renderSummary(
  summary: string,
  opts: { dark?: boolean; center?: boolean; className?: string } = {},
) {
  if (!summary.trim()) return null
  const color = opts.dark ? 'text-gray-300' : 'text-gray-600'
  const center = opts.center ? 'text-center mx-auto max-w-2xl' : ''
  return (
    <p className={`text-sm ${color} leading-relaxed whitespace-pre-line mb-5 ${center} ${opts.className ?? ''}`}>
      {summary}
    </p>
  )
}

/**
 * Renders the sections in the user's order, with the user's own sections at the position of the
 * `custom` entry. If an order has no `custom` entry they go last, as they always did.
 */
export function renderOrderedSections(
  order: SectionOrderItem[],
  renderSection: (section: SectionType) => ReactNode,
  renderCustom: () => ReactNode,
) {
  return (
    <>
      {order.map((item) => (item === 'custom' ? <Fragment key="custom">{renderCustom()}</Fragment> : renderSection(item)))}
      {!order.includes('custom') && renderCustom()}
    </>
  )
}
