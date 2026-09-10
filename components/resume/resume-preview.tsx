'use client'

import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Globe, Linkedin } from 'lucide-react'
import type { ResumeData, ResumeSettings, SectionType } from '@/types/resume'

interface ResumePreviewProps {
  data: ResumeData
  settings: ResumeSettings
  /** Bumped by the parent to request an auto-fit-to-one-page pass */
  fitNonce?: number
  onFit?: (settings: Partial<ResumeSettings>) => void
}

// A4 at 96dpi — same physical size the PDF export uses (210mm x 297mm)
export const PAGE_WIDTH_PX = 794
export const PAGE_HEIGHT_PX = 1123

function formatDate(dateString: string): string {
  if (!dateString) return ''
  // dateString is a month input value: "YYYY-MM". Build the date from local parts so
  // it doesn't get parsed as UTC (which shifts to the previous month in negative timezones).
  const [year, month] = dateString.split('-').map(Number)
  if (!year || !month) return ''
  const date = new Date(year, month - 1, 1)
  return date.toLocaleDateString('es-ES', { month: 'short', year: 'numeric' })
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

function getTypographyStyles(settings: ResumeSettings) {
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
function renderLanguages(languages: ResumeData['languages'], primaryColor: string, style: 'inline' | 'list' = 'inline') {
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

function renderCertifications(certifications: ResumeData['certifications'], _primaryColor: string) {
  if (certifications.length === 0) return null
  
  return (
    <div className="space-y-2">
      {certifications.map((cert) => (
        <div key={cert.id} className="text-xs">
          <div className="font-medium text-gray-800">{cert.name}</div>
          <div className="text-gray-500">
            {cert.issuer} {cert.date && `• ${formatDate(cert.date)}`}
          </div>
        </div>
      ))}
    </div>
  )
}

function renderProjects(projects: ResumeData['projects'], primaryColor: string) {
  if (projects.length === 0) return null
  
  return (
    <div className="space-y-3">
      {projects.map((proj) => (
        <div key={proj.id} className="text-xs">
          <div className="flex items-center gap-2">
            <span className="font-medium text-gray-800">{proj.name}</span>
            {proj.url && (
              <a href={proj.url} target="_blank" rel="noopener noreferrer" className="text-gray-400 hover:text-gray-600">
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

function renderContactLinks(personalInfo: ResumeData['personalInfo']) {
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
function renderCustomSections(
  sections: ResumeData['customSections'],
  opts: { dark?: boolean; center?: boolean } = {},
) {
  const visible = sections.filter(
    (s) => s.title.trim() || s.items.some((i) => i.title.trim() || i.subtitle.trim() || i.description.trim()),
  )
  if (visible.length === 0) return null

  const heading = opts.dark ? 'text-white' : 'text-gray-900'
  const strong = opts.dark ? 'text-gray-100' : 'text-gray-800'
  const sub = opts.dark ? 'text-gray-400' : 'text-gray-500'
  const body = opts.dark ? 'text-gray-300' : 'text-gray-600'

  return (
    <>
      {visible.map((section) => (
        <div key={section.id} className={`mb-5 ${opts.center ? 'text-center' : ''}`}>
          <h2 className={`text-sm font-semibold ${heading} mb-3`}>{section.title || 'Sección'}</h2>
          <div className="space-y-3">
            {section.items
              .filter((i) => i.title.trim() || i.subtitle.trim() || i.description.trim())
              .map((item) => (
                <div key={item.id} className="text-xs">
                  <div className={`flex ${opts.center ? 'justify-center gap-2' : 'justify-between'} items-baseline`}>
                    <span className={`font-medium ${strong}`}>{item.title}</span>
                    {item.date && <span className={`${sub} shrink-0 ml-2`}>{formatDate(item.date)}</span>}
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
function renderSummary(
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

// LinkedIn/ATS-friendly template
function LinkedInTemplate({ data, settings }: ResumePreviewProps) {
  const { personalInfo, summary, customSections, experiences, education, skills, languages, certifications, projects, sectionOrder } = data
  const primaryColor = settings.primaryColor
  const typo = getTypographyStyles(settings)

  const renderSection = (section: SectionType) => {
    switch (section) {
      case 'experience':
        if (experiences.length === 0) return null
        return (
          <div key={section} className="mb-5">
            <h2 className="text-sm font-semibold text-gray-900 mb-3 flex items-center gap-2">
              <span className="w-1 h-4 rounded-full" style={{ backgroundColor: primaryColor }} />
              Experiencia
            </h2>
            <div className="space-y-4">
              {experiences.map((exp) => (
                <div key={exp.id} className="pl-3 border-l-2 border-gray-100">
                  <div className="flex justify-between items-baseline">
                    <h3 className="font-medium text-sm text-gray-900">{exp.position || 'Cargo'}</h3>
                    <span className="text-xs text-gray-400 shrink-0 ml-2">
                      {formatDate(exp.startDate)} - {exp.endDate ? formatDate(exp.endDate) : 'Presente'}
                    </span>
                  </div>
                  <p className="text-sm text-gray-600">{exp.company || 'Empresa'}</p>
                  {exp.description && (
                    <p className="text-xs text-gray-500 mt-1.5 leading-relaxed whitespace-pre-line">{exp.description}</p>
                  )}
                </div>
              ))}
            </div>
          </div>
        )
      case 'education':
        if (education.length === 0) return null
        return (
          <div key={section} className="mb-5">
            <h2 className="text-sm font-semibold text-gray-900 mb-3 flex items-center gap-2">
              <span className="w-1 h-4 rounded-full" style={{ backgroundColor: primaryColor }} />
              Educación
            </h2>
            <div className="space-y-3">
              {education.map((edu) => (
                <div key={edu.id} className="pl-3 border-l-2 border-gray-100">
                  <div className="flex justify-between items-baseline">
                    <h3 className="font-medium text-sm text-gray-900">{edu.degree || 'Título'}</h3>
                    <span className="text-xs text-gray-400 shrink-0 ml-2">
                      {formatDate(edu.startDate)} - {edu.endDate ? formatDate(edu.endDate) : 'Presente'}
                    </span>
                  </div>
                  <p className="text-sm text-gray-600">{edu.institution || 'Institución'}</p>
                  {edu.description && (
                    <p className="text-xs text-gray-500 mt-1 leading-relaxed whitespace-pre-line">{edu.description}</p>
                  )}
                </div>
              ))}
            </div>
          </div>
        )
      case 'skills':
        if (skills.length === 0) return null
        return (
          <div key={section} className="mb-5">
            <h2 className="text-sm font-semibold text-gray-900 mb-3 flex items-center gap-2">
              <span className="w-1 h-4 rounded-full" style={{ backgroundColor: primaryColor }} />
              Habilidades
            </h2>
            <div className="flex flex-wrap gap-1.5">
              {skills.map((skill) => (
                <span key={skill} className="px-2 py-0.5 text-xs rounded bg-gray-100 text-gray-700">{skill}</span>
              ))}
            </div>
          </div>
        )
      case 'languages':
        if (languages.length === 0) return null
        return (
          <div key={section} className="mb-5">
            <h2 className="text-sm font-semibold text-gray-900 mb-3 flex items-center gap-2">
              <span className="w-1 h-4 rounded-full" style={{ backgroundColor: primaryColor }} />
              Idiomas
            </h2>
            {renderLanguages(languages, primaryColor)}
          </div>
        )
      case 'certifications':
        if (certifications.length === 0) return null
        return (
          <div key={section} className="mb-5">
            <h2 className="text-sm font-semibold text-gray-900 mb-3 flex items-center gap-2">
              <span className="w-1 h-4 rounded-full" style={{ backgroundColor: primaryColor }} />
              Certificaciones
            </h2>
            {renderCertifications(certifications, primaryColor)}
          </div>
        )
      case 'projects':
        if (projects.length === 0) return null
        return (
          <div key={section} className="mb-5">
            <h2 className="text-sm font-semibold text-gray-900 mb-3 flex items-center gap-2">
              <span className="w-1 h-4 rounded-full" style={{ backgroundColor: primaryColor }} />
              Proyectos
            </h2>
            {renderProjects(projects, primaryColor)}
          </div>
        )
      default:
        return null
    }
  }

  return (
    <div className="p-8 bg-white h-full" style={{ fontFamily: typo.fontFamily, lineHeight: typo.lineHeight }}>
      <div className="mb-6">
        <div className="flex items-start gap-4">
          {personalInfo.photo && (
            <div className="w-16 h-16 rounded-full overflow-hidden shrink-0 border border-gray-200">
              <img src={personalInfo.photo} alt="Profile" className="w-full h-full object-cover" />
            </div>
          )}
          <div className="flex-1">
            <h1 className="font-bold text-gray-900" style={{ fontSize: typo.fontSize.heading }}>
              {personalInfo.fullName || 'Tu Nombre'}
            </h1>
            <p className="text-gray-600 mt-0.5" style={{ fontSize: typo.fontSize.subheading }}>
              {personalInfo.jobTitle || 'Tu Cargo'}
            </p>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-2 text-xs text-gray-500">
              {personalInfo.location && <span>{personalInfo.location}</span>}
              {personalInfo.email && <span>{personalInfo.email}</span>}
              {personalInfo.phone && <span>{personalInfo.phone}</span>}
              {renderContactLinks(personalInfo)}
            </div>
          </div>
        </div>
        <div className="mt-4 h-0.5 w-full" style={{ backgroundColor: primaryColor }} />
      </div>

      {renderSummary(summary)}
      {sectionOrder.map(renderSection)}
      {renderCustomSections(customSections)}
    </div>
  )
}

// Minimal template
function MinimalTemplate({ data, settings }: ResumePreviewProps) {
  const { personalInfo, summary, customSections, experiences, education, skills, languages, certifications, projects, sectionOrder } = data
  const primaryColor = settings.primaryColor
  const typo = getTypographyStyles(settings)

  const renderSection = (section: SectionType) => {
    switch (section) {
      case 'experience':
        if (experiences.length === 0) return null
        return (
          <div key={section} className="mb-6">
            <h2 className="text-xs font-medium uppercase tracking-widest text-gray-400 mb-4">Experiencia</h2>
            <div className="space-y-5">
              {experiences.map((exp) => (
                <div key={exp.id}>
                  <div className="flex justify-between items-baseline mb-0.5">
                    <h3 className="font-medium text-sm text-gray-900">{exp.position}</h3>
                    <span className="text-xs text-gray-400">{formatDate(exp.startDate)} — {exp.endDate ? formatDate(exp.endDate) : 'Presente'}</span>
                  </div>
                  <p className="text-sm" style={{ color: primaryColor }}>{exp.company}</p>
                  {exp.description && <p className="text-xs text-gray-500 mt-2 leading-relaxed whitespace-pre-line">{exp.description}</p>}
                </div>
              ))}
            </div>
          </div>
        )
      case 'education':
        if (education.length === 0) return null
        return (
          <div key={section} className="mb-6">
            <h2 className="text-xs font-medium uppercase tracking-widest text-gray-400 mb-4">Educación</h2>
            <div className="space-y-4">
              {education.map((edu) => (
                <div key={edu.id}>
                  <div className="flex justify-between items-baseline mb-0.5">
                    <h3 className="font-medium text-sm text-gray-900">{edu.degree}</h3>
                    <span className="text-xs text-gray-400">{formatDate(edu.startDate)} — {edu.endDate ? formatDate(edu.endDate) : 'Presente'}</span>
                  </div>
                  <p className="text-sm" style={{ color: primaryColor }}>{edu.institution}</p>
                </div>
              ))}
            </div>
          </div>
        )
      case 'skills':
        if (skills.length === 0) return null
        return (
          <div key={section} className="mb-6">
            <h2 className="text-xs font-medium uppercase tracking-widest text-gray-400 mb-3">Habilidades</h2>
            <p className="text-sm text-gray-600">{skills.join(' · ')}</p>
          </div>
        )
      case 'languages':
        if (languages.length === 0) return null
        return (
          <div key={section} className="mb-6">
            <h2 className="text-xs font-medium uppercase tracking-widest text-gray-400 mb-3">Idiomas</h2>
            <p className="text-sm text-gray-600">{languages.map(l => `${l.name} (${l.level})`).join(' · ')}</p>
          </div>
        )
      case 'certifications':
        if (certifications.length === 0) return null
        return (
          <div key={section} className="mb-6">
            <h2 className="text-xs font-medium uppercase tracking-widest text-gray-400 mb-3">Certificaciones</h2>
            {renderCertifications(certifications, primaryColor)}
          </div>
        )
      case 'projects':
        if (projects.length === 0) return null
        return (
          <div key={section} className="mb-6">
            <h2 className="text-xs font-medium uppercase tracking-widest text-gray-400 mb-3">Proyectos</h2>
            {renderProjects(projects, primaryColor)}
          </div>
        )
      default:
        return null
    }
  }

  return (
    <div className="p-10 bg-white h-full" style={{ fontFamily: typo.fontFamily, lineHeight: typo.lineHeight }}>
      <div className="mb-8">
        <h1 className="text-2xl font-light tracking-wide text-gray-900 mb-1">{personalInfo.fullName || 'Tu Nombre'}</h1>
        <p className="text-sm tracking-wider uppercase" style={{ color: primaryColor }}>{personalInfo.jobTitle || 'Tu Cargo'}</p>
        <div className="flex flex-wrap gap-4 mt-3 text-xs text-gray-500">
          {personalInfo.email && <span>{personalInfo.email}</span>}
          {personalInfo.phone && <span>{personalInfo.phone}</span>}
          {personalInfo.location && <span>{personalInfo.location}</span>}
          {renderContactLinks(personalInfo)}
        </div>
      </div>
      {renderSummary(summary)}
      {sectionOrder.map(renderSection)}
      {renderCustomSections(customSections)}
    </div>
  )
}

// Professional template
function ProfessionalTemplate({ data, settings }: ResumePreviewProps) {
  const { personalInfo, summary, customSections, experiences, education, skills, languages, certifications, projects, sectionOrder } = data
  const primaryColor = settings.primaryColor
  const typo = getTypographyStyles(settings)

  const renderSection = (section: SectionType) => {
    const sectionHeader = (title: string) => (
      <h2 className="text-xs font-bold uppercase tracking-wider mb-3 pb-1 border-b-2" style={{ color: primaryColor, borderColor: primaryColor }}>
        {title}
      </h2>
    )

    switch (section) {
      case 'experience':
        if (experiences.length === 0) return null
        return (
          <div key={section} className="mb-5">
            {sectionHeader('Experiencia Profesional')}
            <div className="space-y-3">
              {experiences.map((exp) => (
                <div key={exp.id} className="flex gap-3">
                  <div className="w-1 rounded-full shrink-0" style={{ backgroundColor: primaryColor + '30' }} />
                  <div className="flex-1">
                    <div className="flex justify-between items-baseline">
                      <h3 className="font-semibold text-sm text-gray-900">{exp.position}</h3>
                      <span className="text-xs text-gray-500">{formatDate(exp.startDate)} - {exp.endDate ? formatDate(exp.endDate) : 'Presente'}</span>
                    </div>
                    <p className="text-sm text-gray-600">{exp.company}</p>
                    {exp.description && <p className="text-xs text-gray-500 mt-1 leading-relaxed whitespace-pre-line">{exp.description}</p>}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )
      case 'education':
        if (education.length === 0) return null
        return (
          <div key={section} className="mb-5">
            {sectionHeader('Formación Académica')}
            <div className="space-y-2">
              {education.map((edu) => (
                <div key={edu.id} className="flex justify-between items-baseline">
                  <div>
                    <span className="font-medium text-sm text-gray-900">{edu.degree}</span>
                    <span className="text-sm text-gray-500"> — {edu.institution}</span>
                  </div>
                  <span className="text-xs text-gray-400">{formatDate(edu.endDate) || formatDate(edu.startDate)}</span>
                </div>
              ))}
            </div>
          </div>
        )
      case 'skills':
        if (skills.length === 0) return null
        return (
          <div key={section} className="mb-5">
            {sectionHeader('Habilidades')}
            <div className="flex flex-wrap gap-1.5">
              {skills.map((skill) => (
                <span key={skill} className="px-2 py-0.5 text-xs rounded text-white" style={{ backgroundColor: primaryColor }}>{skill}</span>
              ))}
            </div>
          </div>
        )
      case 'languages':
        if (languages.length === 0) return null
        return (
          <div key={section} className="mb-5">
            {sectionHeader('Idiomas')}
            {renderLanguages(languages, primaryColor, 'list')}
          </div>
        )
      case 'certifications':
        if (certifications.length === 0) return null
        return (
          <div key={section} className="mb-5">
            {sectionHeader('Certificaciones')}
            {renderCertifications(certifications, primaryColor)}
          </div>
        )
      case 'projects':
        if (projects.length === 0) return null
        return (
          <div key={section} className="mb-5">
            {sectionHeader('Proyectos')}
            {renderProjects(projects, primaryColor)}
          </div>
        )
      default:
        return null
    }
  }

  return (
    <div className="h-full bg-white" style={{ fontFamily: typo.fontFamily, lineHeight: typo.lineHeight }}>
      <div className="p-6 text-white" style={{ backgroundColor: primaryColor }}>
        <div className="flex items-center gap-4">
          {personalInfo.photo && (
            <div className="w-14 h-14 rounded overflow-hidden border-2 border-white/30 shrink-0">
              <img src={personalInfo.photo} alt="Profile" className="w-full h-full object-cover" />
            </div>
          )}
          <div>
            <h1 className="text-xl font-bold">{personalInfo.fullName || 'Tu Nombre'}</h1>
            <p className="text-sm opacity-90">{personalInfo.jobTitle || 'Tu Cargo'}</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-4 mt-3 text-xs opacity-80">
          {personalInfo.email && <span>{personalInfo.email}</span>}
          {personalInfo.phone && <span>{personalInfo.phone}</span>}
          {personalInfo.location && <span>{personalInfo.location}</span>}
        </div>
      </div>
      <div className="p-6">
        {renderSummary(summary)}
        {sectionOrder.map(renderSection)}
        {renderCustomSections(customSections)}
      </div>
    </div>
  )
}

// Compact template
function CompactTemplate({ data, settings }: ResumePreviewProps) {
  const { personalInfo, summary, customSections, experiences, education, skills, languages, certifications, projects } = data
  const primaryColor = settings.primaryColor
  const typo = getTypographyStyles(settings)

  return (
    <div className="p-5 bg-white h-full text-xs" style={{ fontFamily: typo.fontFamily, lineHeight: typo.lineHeight }}>
      <div className="flex items-start justify-between mb-4 pb-3 border-b" style={{ borderColor: primaryColor }}>
        <div className="flex items-center gap-3">
          {personalInfo.photo && (
            <div className="w-12 h-12 rounded overflow-hidden shrink-0">
              <img src={personalInfo.photo} alt="Profile" className="w-full h-full object-cover" />
            </div>
          )}
          <div>
            <h1 className="text-base font-bold text-gray-900">{personalInfo.fullName || 'Tu Nombre'}</h1>
            <p className="text-sm" style={{ color: primaryColor }}>{personalInfo.jobTitle || 'Tu Cargo'}</p>
          </div>
        </div>
        <div className="text-right text-gray-500 space-y-0.5">
          {personalInfo.email && <div>{personalInfo.email}</div>}
          {personalInfo.phone && <div>{personalInfo.phone}</div>}
          {personalInfo.location && <div>{personalInfo.location}</div>}
        </div>
      </div>

      {renderSummary(summary)}
      <div className="grid grid-cols-3 gap-4">
        <div className="col-span-2 space-y-3">
          {experiences.length > 0 && (
            <div>
              <h2 className="font-bold uppercase text-gray-900 mb-2">Experiencia</h2>
              <div className="space-y-2">
                {experiences.map((exp) => (
                  <div key={exp.id}>
                    <div className="flex justify-between">
                      <span className="font-semibold text-gray-900">{exp.position}</span>
                      <span className="text-gray-400">{formatDate(exp.startDate)} - {exp.endDate ? formatDate(exp.endDate) : 'Actual'}</span>
                    </div>
                    <p className="text-gray-600">{exp.company}</p>
                    {exp.description && <p className="text-gray-500 mt-0.5 leading-relaxed whitespace-pre-line">{exp.description}</p>}
                  </div>
                ))}
              </div>
            </div>
          )}

          {education.length > 0 && (
            <div>
              <h2 className="font-bold uppercase text-gray-900 mb-2">Educación</h2>
              <div className="space-y-1.5">
                {education.map((edu) => (
                  <div key={edu.id} className="flex justify-between">
                    <div>
                      <span className="font-semibold text-gray-900">{edu.degree}</span>
                      <span className="text-gray-500"> — {edu.institution}</span>
                    </div>
                    <span className="text-gray-400 shrink-0">{formatDate(edu.endDate) || formatDate(edu.startDate)}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {projects.length > 0 && (
            <div>
              <h2 className="font-bold uppercase text-gray-900 mb-2">Proyectos</h2>
              {renderProjects(projects, primaryColor)}
            </div>
          )}
        </div>

        <div className="space-y-3">
          {skills.length > 0 && (
            <div>
              <h2 className="font-bold uppercase text-gray-900 mb-2">Skills</h2>
              <div className="flex flex-wrap gap-1">
                {skills.map((skill) => (
                  <span key={skill} className="px-1.5 py-0.5 rounded bg-gray-100 text-gray-700">{skill}</span>
                ))}
              </div>
            </div>
          )}

          {languages.length > 0 && (
            <div>
              <h2 className="font-bold uppercase text-gray-900 mb-2">Idiomas</h2>
              {renderLanguages(languages, primaryColor, 'list')}
            </div>
          )}

          {certifications.length > 0 && (
            <div>
              <h2 className="font-bold uppercase text-gray-900 mb-2">Certificaciones</h2>
              {renderCertifications(certifications, primaryColor)}
            </div>
          )}
        </div>
      </div>
      {renderCustomSections(customSections)}
    </div>
  )
}

// Modern template with sidebar
function ModernTemplate({ data, settings }: ResumePreviewProps) {
  const { personalInfo, summary, customSections, experiences, education, skills, languages, certifications, projects } = data
  const primaryColor = settings.primaryColor
  const typo = getTypographyStyles(settings)

  return (
    <div className="h-full flex bg-white" style={{ fontFamily: typo.fontFamily, lineHeight: typo.lineHeight }}>
      {/* Sidebar */}
      <div className="w-1/3 text-white p-5" style={{ backgroundColor: primaryColor }}>
        {personalInfo.photo && (
          <div className="w-20 h-20 rounded-full overflow-hidden mx-auto mb-4 border-2 border-white/30">
            <img src={personalInfo.photo} alt="Profile" className="w-full h-full object-cover" />
          </div>
        )}
        
        <div className="space-y-4 text-xs">
          <div>
            <h3 className="font-bold uppercase tracking-wider text-white/70 mb-2">Contacto</h3>
            <div className="space-y-1 text-white/90">
              {personalInfo.email && <p>{personalInfo.email}</p>}
              {personalInfo.phone && <p>{personalInfo.phone}</p>}
              {personalInfo.location && <p>{personalInfo.location}</p>}
              {personalInfo.website && <p>{personalInfo.website.replace(/^https?:\/\//, '')}</p>}
              {personalInfo.linkedin && <p>{personalInfo.linkedin}</p>}
            </div>
          </div>

          {skills.length > 0 && (
            <div>
              <h3 className="font-bold uppercase tracking-wider text-white/70 mb-2">Habilidades</h3>
              <div className="flex flex-wrap gap-1">
                {skills.map((skill) => (
                  <span key={skill} className="px-2 py-0.5 rounded bg-white/20 text-white">{skill}</span>
                ))}
              </div>
            </div>
          )}

          {languages.length > 0 && (
            <div>
              <h3 className="font-bold uppercase tracking-wider text-white/70 mb-2">Idiomas</h3>
              <div className="space-y-1 text-white/90">
                {languages.map((lang) => (
                  <p key={lang.id}>{lang.name} - {lang.level}</p>
                ))}
              </div>
            </div>
          )}

          {certifications.length > 0 && (
            <div>
              <h3 className="font-bold uppercase tracking-wider text-white/70 mb-2">Certificaciones</h3>
              <div className="space-y-2 text-white/90">
                {certifications.map((cert) => (
                  <div key={cert.id}>
                    <p className="font-medium">{cert.name}</p>
                    <p className="text-white/60">{cert.issuer}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 p-6">
        <h1 className="text-xl font-bold text-gray-900">{personalInfo.fullName || 'Tu Nombre'}</h1>
        <p className="text-sm mb-4" style={{ color: primaryColor }}>{personalInfo.jobTitle || 'Tu Cargo'}</p>

        {renderSummary(summary)}
        {experiences.length > 0 && (
          <div className="mb-5">
            <h2 className="text-sm font-bold uppercase tracking-wider text-gray-900 mb-3 pb-1 border-b">Experiencia</h2>
            <div className="space-y-3 text-xs">
              {experiences.map((exp) => (
                <div key={exp.id}>
                  <div className="flex justify-between items-baseline">
                    <h3 className="font-semibold text-gray-900">{exp.position}</h3>
                    <span className="text-gray-400">{formatDate(exp.startDate)} - {exp.endDate ? formatDate(exp.endDate) : 'Presente'}</span>
                  </div>
                  <p style={{ color: primaryColor }}>{exp.company}</p>
                  {exp.description && <p className="text-gray-500 mt-1 leading-relaxed whitespace-pre-line">{exp.description}</p>}
                </div>
              ))}
            </div>
          </div>
        )}

        {education.length > 0 && (
          <div className="mb-5">
            <h2 className="text-sm font-bold uppercase tracking-wider text-gray-900 mb-3 pb-1 border-b">Educación</h2>
            <div className="space-y-2 text-xs">
              {education.map((edu) => (
                <div key={edu.id}>
                  <div className="flex justify-between items-baseline">
                    <h3 className="font-semibold text-gray-900">{edu.degree}</h3>
                    <span className="text-gray-400">{formatDate(edu.endDate) || formatDate(edu.startDate)}</span>
                  </div>
                  <p style={{ color: primaryColor }}>{edu.institution}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {projects.length > 0 && (
          <div>
            <h2 className="text-sm font-bold uppercase tracking-wider text-gray-900 mb-3 pb-1 border-b">Proyectos</h2>
            {renderProjects(projects, primaryColor)}
          </div>
        )}
        {renderCustomSections(customSections)}
      </div>
    </div>
  )
}

// Elegant template with serif
function ElegantTemplate({ data, settings }: ResumePreviewProps) {
  const { personalInfo, summary, customSections, experiences, education, skills, languages, certifications, projects, sectionOrder } = data
  const primaryColor = settings.primaryColor
  const typo = getTypographyStyles(settings)

  const renderSection = (section: SectionType) => {
    switch (section) {
      case 'experience':
        if (experiences.length === 0) return null
        return (
          <div key={section} className="mb-6">
            <h2 className="text-center text-xs uppercase tracking-[0.3em] text-gray-400 mb-4">Experiencia</h2>
            <div className="space-y-4">
              {experiences.map((exp) => (
                <div key={exp.id} className="text-center">
                  <h3 className="font-semibold text-sm text-gray-900">{exp.position}</h3>
                  <p className="text-sm italic" style={{ color: primaryColor }}>{exp.company}</p>
                  <p className="text-xs text-gray-400 mt-0.5">{formatDate(exp.startDate)} — {exp.endDate ? formatDate(exp.endDate) : 'Presente'}</p>
                  {exp.description && <p className="text-xs text-gray-500 mt-2 max-w-md mx-auto leading-relaxed whitespace-pre-line">{exp.description}</p>}
                </div>
              ))}
            </div>
          </div>
        )
      case 'education':
        if (education.length === 0) return null
        return (
          <div key={section} className="mb-6">
            <h2 className="text-center text-xs uppercase tracking-[0.3em] text-gray-400 mb-4">Educación</h2>
            <div className="space-y-3 text-center">
              {education.map((edu) => (
                <div key={edu.id}>
                  <h3 className="font-semibold text-sm text-gray-900">{edu.degree}</h3>
                  <p className="text-sm italic" style={{ color: primaryColor }}>{edu.institution}</p>
                  <p className="text-xs text-gray-400">{formatDate(edu.endDate) || formatDate(edu.startDate)}</p>
                </div>
              ))}
            </div>
          </div>
        )
      case 'skills':
        if (skills.length === 0) return null
        return (
          <div key={section} className="mb-6 text-center">
            <h2 className="text-xs uppercase tracking-[0.3em] text-gray-400 mb-3">Habilidades</h2>
            <p className="text-sm text-gray-600 italic">{skills.join(' • ')}</p>
          </div>
        )
      case 'languages':
        if (languages.length === 0) return null
        return (
          <div key={section} className="mb-6 text-center">
            <h2 className="text-xs uppercase tracking-[0.3em] text-gray-400 mb-3">Idiomas</h2>
            <p className="text-sm text-gray-600 italic">{languages.map(l => `${l.name} (${l.level})`).join(' • ')}</p>
          </div>
        )
      case 'certifications':
        if (certifications.length === 0) return null
        return (
          <div key={section} className="mb-6 text-center">
            <h2 className="text-xs uppercase tracking-[0.3em] text-gray-400 mb-3">Certificaciones</h2>
            <div className="space-y-2">
              {certifications.map((cert) => (
                <p key={cert.id} className="text-sm text-gray-600 italic">{cert.name} — {cert.issuer}</p>
              ))}
            </div>
          </div>
        )
      case 'projects':
        if (projects.length === 0) return null
        return (
          <div key={section} className="mb-6 text-center">
            <h2 className="text-xs uppercase tracking-[0.3em] text-gray-400 mb-3">Proyectos</h2>
            <div className="space-y-3">
              {projects.map((proj) => (
                <div key={proj.id}>
                  <p className="font-semibold text-sm text-gray-900">{proj.name}</p>
                  {proj.description && <p className="text-xs text-gray-500 italic mt-1 whitespace-pre-line">{proj.description}</p>}
                </div>
              ))}
            </div>
          </div>
        )
      default:
        return null
    }
  }

  return (
    <div className="p-10 bg-white h-full" style={{ fontFamily: 'Georgia, serif', lineHeight: typo.lineHeight }}>
      <div className="text-center mb-8">
        <h1 className="text-3xl font-normal tracking-wide text-gray-900 mb-2">{personalInfo.fullName || 'Tu Nombre'}</h1>
        <div className="flex justify-center items-center gap-2 mb-3">
          <div className="h-px w-12 bg-gray-300" />
          <p className="text-sm tracking-widest uppercase" style={{ color: primaryColor }}>{personalInfo.jobTitle || 'Tu Cargo'}</p>
          <div className="h-px w-12 bg-gray-300" />
        </div>
        <div className="flex justify-center flex-wrap gap-4 text-xs text-gray-500 italic">
          {personalInfo.email && <span>{personalInfo.email}</span>}
          {personalInfo.phone && <span>{personalInfo.phone}</span>}
          {personalInfo.location && <span>{personalInfo.location}</span>}
        </div>
      </div>
      {renderSummary(summary, { center: true })}
      {sectionOrder.map(renderSection)}
      {renderCustomSections(customSections, { center: true })}
    </div>
  )
}

// Timeline template
function TimelineTemplate({ data, settings }: ResumePreviewProps) {
  const { personalInfo, summary, customSections, experiences, education, skills, languages, certifications, projects } = data
  const primaryColor = settings.primaryColor
  const typo = getTypographyStyles(settings)

  return (
    <div className="p-8 bg-white h-full" style={{ fontFamily: typo.fontFamily, lineHeight: typo.lineHeight }}>
      <div className="mb-6">
        <h1 className="text-xl font-bold text-gray-900">{personalInfo.fullName || 'Tu Nombre'}</h1>
        <p className="text-sm" style={{ color: primaryColor }}>{personalInfo.jobTitle || 'Tu Cargo'}</p>
        <div className="flex flex-wrap gap-3 mt-2 text-xs text-gray-500">
          {personalInfo.email && <span>{personalInfo.email}</span>}
          {personalInfo.phone && <span>{personalInfo.phone}</span>}
          {personalInfo.location && <span>{personalInfo.location}</span>}
        </div>
      </div>

      {renderSummary(summary)}
      <div className="relative">
        {/* Timeline line */}
        <div className="absolute left-2 top-0 bottom-0 w-0.5" style={{ backgroundColor: primaryColor + '30' }} />

        {experiences.length > 0 && (
          <div className="mb-6">
            <h2 className="text-sm font-bold text-gray-900 mb-3 pl-6">Experiencia</h2>
            <div className="space-y-4">
              {experiences.map((exp) => (
                <div key={exp.id} className="relative pl-6">
                  <div className="absolute left-0 top-1 w-4 h-4 rounded-full border-2 bg-white" style={{ borderColor: primaryColor }} />
                  <div className="text-xs">
                    <div className="flex justify-between items-baseline">
                      <h3 className="font-semibold text-gray-900">{exp.position}</h3>
                      <span className="text-gray-400">{formatDate(exp.startDate)} - {exp.endDate ? formatDate(exp.endDate) : 'Presente'}</span>
                    </div>
                    <p style={{ color: primaryColor }}>{exp.company}</p>
                    {exp.description && <p className="text-gray-500 mt-1 leading-relaxed whitespace-pre-line">{exp.description}</p>}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {education.length > 0 && (
          <div className="mb-6">
            <h2 className="text-sm font-bold text-gray-900 mb-3 pl-6">Educación</h2>
            <div className="space-y-4">
              {education.map((edu) => (
                <div key={edu.id} className="relative pl-6">
                  <div className="absolute left-0 top-1 w-4 h-4 rounded-full border-2 bg-white" style={{ borderColor: primaryColor }} />
                  <div className="text-xs">
                    <h3 className="font-semibold text-gray-900">{edu.degree}</h3>
                    <p style={{ color: primaryColor }}>{edu.institution}</p>
                    <p className="text-gray-400">{formatDate(edu.startDate)} - {edu.endDate ? formatDate(edu.endDate) : 'Presente'}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 gap-4 mt-4">
        {skills.length > 0 && (
          <div>
            <h2 className="text-sm font-bold text-gray-900 mb-2">Habilidades</h2>
            <div className="flex flex-wrap gap-1">
              {skills.map((skill) => (
                <span key={skill} className="px-2 py-0.5 text-xs rounded" style={{ backgroundColor: primaryColor + '15', color: primaryColor }}>{skill}</span>
              ))}
            </div>
          </div>
        )}
        {languages.length > 0 && (
          <div>
            <h2 className="text-sm font-bold text-gray-900 mb-2">Idiomas</h2>
            {renderLanguages(languages, primaryColor, 'list')}
          </div>
        )}
        {certifications.length > 0 && (
          <div>
            <h2 className="text-sm font-bold text-gray-900 mb-2">Certificaciones</h2>
            {renderCertifications(certifications, primaryColor)}
          </div>
        )}
        {projects.length > 0 && (
          <div className="col-span-2">
            <h2 className="text-sm font-bold text-gray-900 mb-2">Proyectos</h2>
            {renderProjects(projects, primaryColor)}
          </div>
        )}
      </div>
      {renderCustomSections(customSections)}
    </div>
  )
}

// Creative template
function CreativeTemplate({ data, settings }: ResumePreviewProps) {
  const { personalInfo, summary, customSections, experiences, education, skills, languages, certifications, projects } = data
  const primaryColor = settings.primaryColor
  const typo = getTypographyStyles(settings)

  return (
    <div className="h-full bg-white overflow-hidden" style={{ fontFamily: typo.fontFamily, lineHeight: typo.lineHeight }}>
      {/* Decorative header */}
      <div className="relative h-24" style={{ backgroundColor: primaryColor }}>
        <div className="absolute -bottom-6 left-6">
          {personalInfo.photo ? (
            <div className="w-20 h-20 rounded-lg overflow-hidden border-4 border-white shadow-lg">
              <img src={personalInfo.photo} alt="Profile" className="w-full h-full object-cover" />
            </div>
          ) : (
            <div className="w-20 h-20 rounded-lg bg-white border-4 border-white shadow-lg flex items-center justify-center text-2xl font-bold" style={{ color: primaryColor }}>
              {personalInfo.fullName?.charAt(0) || 'CV'}
            </div>
          )}
        </div>
      </div>

      <div className="pt-10 px-6 pb-6">
        <div className="mb-4">
          <h1 className="text-xl font-bold text-gray-900">{personalInfo.fullName || 'Tu Nombre'}</h1>
          <p className="text-sm" style={{ color: primaryColor }}>{personalInfo.jobTitle || 'Tu Cargo'}</p>
          <div className="flex flex-wrap gap-3 mt-2 text-xs text-gray-500">
            {personalInfo.email && <span>{personalInfo.email}</span>}
            {personalInfo.phone && <span>{personalInfo.phone}</span>}
            {personalInfo.location && <span>{personalInfo.location}</span>}
          </div>
        </div>

        {renderSummary(summary)}
        <div className="grid grid-cols-5 gap-4">
          <div className="col-span-3 space-y-4">
            {experiences.length > 0 && (
              <div>
                <h2 className="text-sm font-bold text-gray-900 mb-2 flex items-center gap-2">
                  <span className="w-6 h-0.5 rounded" style={{ backgroundColor: primaryColor }} />
                  Experiencia
                </h2>
                <div className="space-y-3 text-xs">
                  {experiences.map((exp) => (
                    <div key={exp.id} className="p-3 rounded-lg bg-gray-50">
                      <div className="flex justify-between items-baseline mb-1">
                        <h3 className="font-semibold text-gray-900">{exp.position}</h3>
                        <span className="text-gray-400">{formatDate(exp.startDate)} - {exp.endDate ? formatDate(exp.endDate) : 'Presente'}</span>
                      </div>
                      <p style={{ color: primaryColor }}>{exp.company}</p>
                      {exp.description && <p className="text-gray-500 mt-1 leading-relaxed whitespace-pre-line">{exp.description}</p>}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {projects.length > 0 && (
              <div>
                <h2 className="text-sm font-bold text-gray-900 mb-2 flex items-center gap-2">
                  <span className="w-6 h-0.5 rounded" style={{ backgroundColor: primaryColor }} />
                  Proyectos
                </h2>
                {renderProjects(projects, primaryColor)}
              </div>
            )}
          </div>

          <div className="col-span-2 space-y-4">
            {education.length > 0 && (
              <div>
                <h2 className="text-sm font-bold text-gray-900 mb-2">Educación</h2>
                <div className="space-y-2 text-xs">
                  {education.map((edu) => (
                    <div key={edu.id} className="p-2 rounded" style={{ backgroundColor: primaryColor + '10' }}>
                      <h3 className="font-semibold text-gray-900">{edu.degree}</h3>
                      <p className="text-gray-600">{edu.institution}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {skills.length > 0 && (
              <div>
                <h2 className="text-sm font-bold text-gray-900 mb-2">Skills</h2>
                <div className="flex flex-wrap gap-1">
                  {skills.map((skill) => (
                    <span key={skill} className="px-2 py-0.5 text-xs rounded-full text-white" style={{ backgroundColor: primaryColor }}>{skill}</span>
                  ))}
                </div>
              </div>
            )}

            {languages.length > 0 && (
              <div>
                <h2 className="text-sm font-bold text-gray-900 mb-2">Idiomas</h2>
                {renderLanguages(languages, primaryColor, 'list')}
              </div>
            )}

            {certifications.length > 0 && (
              <div>
                <h2 className="text-sm font-bold text-gray-900 mb-2">Certificaciones</h2>
                {renderCertifications(certifications, primaryColor)}
              </div>
            )}
          </div>
        </div>
        {renderCustomSections(customSections)}
      </div>
    </div>
  )
}

// Classic template
function ClassicTemplate({ data, settings }: ResumePreviewProps) {
  const { personalInfo, summary, customSections, experiences, education, skills, languages, certifications, projects, sectionOrder } = data
  const primaryColor = settings.primaryColor
  const typo = getTypographyStyles(settings)

  const renderSection = (section: SectionType) => {
    switch (section) {
      case 'experience':
        if (experiences.length === 0) return null
        return (
          <div key={section} className="mb-5">
            <h2 className="text-sm font-bold text-gray-900 mb-3 border-b pb-1">Experiencia Profesional</h2>
            <div className="space-y-3 text-xs">
              {experiences.map((exp) => (
                <div key={exp.id}>
                  <div className="flex justify-between items-baseline">
                    <h3 className="font-semibold text-gray-900">{exp.position}</h3>
                    <span className="text-gray-500">{formatDate(exp.startDate)} - {exp.endDate ? formatDate(exp.endDate) : 'Presente'}</span>
                  </div>
                  <p className="text-gray-600 italic">{exp.company}</p>
                  {exp.description && <p className="text-gray-500 mt-1 leading-relaxed whitespace-pre-line">{exp.description}</p>}
                </div>
              ))}
            </div>
          </div>
        )
      case 'education':
        if (education.length === 0) return null
        return (
          <div key={section} className="mb-5">
            <h2 className="text-sm font-bold text-gray-900 mb-3 border-b pb-1">Educación</h2>
            <div className="space-y-2 text-xs">
              {education.map((edu) => (
                <div key={edu.id}>
                  <div className="flex justify-between items-baseline">
                    <h3 className="font-semibold text-gray-900">{edu.degree}</h3>
                    <span className="text-gray-500">{formatDate(edu.endDate) || formatDate(edu.startDate)}</span>
                  </div>
                  <p className="text-gray-600 italic">{edu.institution}</p>
                </div>
              ))}
            </div>
          </div>
        )
      case 'skills':
        if (skills.length === 0) return null
        return (
          <div key={section} className="mb-5">
            <h2 className="text-sm font-bold text-gray-900 mb-3 border-b pb-1">Habilidades</h2>
            <p className="text-xs text-gray-600">{skills.join(', ')}</p>
          </div>
        )
      case 'languages':
        if (languages.length === 0) return null
        return (
          <div key={section} className="mb-5">
            <h2 className="text-sm font-bold text-gray-900 mb-3 border-b pb-1">Idiomas</h2>
            {renderLanguages(languages, primaryColor, 'list')}
          </div>
        )
      case 'certifications':
        if (certifications.length === 0) return null
        return (
          <div key={section} className="mb-5">
            <h2 className="text-sm font-bold text-gray-900 mb-3 border-b pb-1">Certificaciones</h2>
            {renderCertifications(certifications, primaryColor)}
          </div>
        )
      case 'projects':
        if (projects.length === 0) return null
        return (
          <div key={section} className="mb-5">
            <h2 className="text-sm font-bold text-gray-900 mb-3 border-b pb-1">Proyectos</h2>
            {renderProjects(projects, primaryColor)}
          </div>
        )
      default:
        return null
    }
  }

  return (
    <div className="p-8 bg-white h-full" style={{ fontFamily: typo.fontFamily, lineHeight: typo.lineHeight }}>
      <div className="text-center mb-6 pb-4 border-b-2" style={{ borderColor: primaryColor }}>
        <h1 className="text-2xl font-bold text-gray-900">{personalInfo.fullName || 'Tu Nombre'}</h1>
        <p className="text-sm text-gray-600 mt-1">{personalInfo.jobTitle || 'Tu Cargo'}</p>
        <div className="flex justify-center flex-wrap gap-4 mt-2 text-xs text-gray-500">
          {personalInfo.email && <span>{personalInfo.email}</span>}
          {personalInfo.phone && <span>{personalInfo.phone}</span>}
          {personalInfo.location && <span>{personalInfo.location}</span>}
        </div>
      </div>
      {renderSummary(summary, { center: true })}
      {sectionOrder.map(renderSection)}
      {renderCustomSections(customSections, { center: true })}
    </div>
  )
}

// Executive template
function ExecutiveTemplate({ data, settings }: ResumePreviewProps) {
  const { personalInfo, summary, customSections, experiences, education, skills, languages, certifications, projects } = data
  const primaryColor = settings.primaryColor
  const typo = getTypographyStyles(settings)

  return (
    <div className="h-full bg-white" style={{ fontFamily: typo.fontFamily, lineHeight: typo.lineHeight }}>
      {/* Top accent bar */}
      <div className="h-2" style={{ backgroundColor: primaryColor }} />
      
      <div className="p-6">
        <div className="flex items-start gap-4 mb-5">
          {personalInfo.photo && (
            <div className="w-16 h-16 rounded overflow-hidden shrink-0">
              <img src={personalInfo.photo} alt="Profile" className="w-full h-full object-cover" />
            </div>
          )}
          <div className="flex-1">
            <h1 className="text-xl font-bold text-gray-900">{personalInfo.fullName || 'Tu Nombre'}</h1>
            <p className="text-sm" style={{ color: primaryColor }}>{personalInfo.jobTitle || 'Tu Cargo'}</p>
            <div className="flex flex-wrap gap-3 mt-1 text-xs text-gray-500">
              {personalInfo.email && <span>{personalInfo.email}</span>}
              {personalInfo.phone && <span>{personalInfo.phone}</span>}
              {personalInfo.location && <span>{personalInfo.location}</span>}
            </div>
          </div>
        </div>

        {renderSummary(summary)}
        <div className="grid grid-cols-3 gap-5">
          <div className="col-span-2 space-y-4">
            {experiences.length > 0 && (
              <div>
                <h2 className="text-xs font-bold uppercase tracking-wider text-gray-900 mb-2 pb-1 border-b">Experiencia</h2>
                <div className="space-y-3 text-xs">
                  {experiences.map((exp) => (
                    <div key={exp.id}>
                      <div className="flex justify-between items-baseline">
                        <h3 className="font-semibold text-gray-900">{exp.position}</h3>
                        <span className="text-gray-400">{formatDate(exp.startDate)} - {exp.endDate ? formatDate(exp.endDate) : 'Presente'}</span>
                      </div>
                      <p style={{ color: primaryColor }}>{exp.company}</p>
                      {exp.description && <p className="text-gray-500 mt-1 leading-relaxed whitespace-pre-line">{exp.description}</p>}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {education.length > 0 && (
              <div>
                <h2 className="text-xs font-bold uppercase tracking-wider text-gray-900 mb-2 pb-1 border-b">Educación</h2>
                <div className="space-y-2 text-xs">
                  {education.map((edu) => (
                    <div key={edu.id} className="flex justify-between items-baseline">
                      <div>
                        <span className="font-semibold text-gray-900">{edu.degree}</span>
                        <span className="text-gray-500"> — {edu.institution}</span>
                      </div>
                      <span className="text-gray-400">{formatDate(edu.endDate) || formatDate(edu.startDate)}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {projects.length > 0 && (
              <div>
                <h2 className="text-xs font-bold uppercase tracking-wider text-gray-900 mb-2 pb-1 border-b">Proyectos</h2>
                {renderProjects(projects, primaryColor)}
              </div>
            )}
          </div>

          <div className="space-y-4 p-3 rounded" style={{ backgroundColor: primaryColor + '08' }}>
            {skills.length > 0 && (
              <div>
                <h2 className="text-xs font-bold uppercase tracking-wider text-gray-900 mb-2">Habilidades</h2>
                <div className="flex flex-wrap gap-1">
                  {skills.map((skill) => (
                    <span key={skill} className="px-1.5 py-0.5 text-xs rounded bg-white text-gray-700 border">{skill}</span>
                  ))}
                </div>
              </div>
            )}

            {languages.length > 0 && (
              <div>
                <h2 className="text-xs font-bold uppercase tracking-wider text-gray-900 mb-2">Idiomas</h2>
                {renderLanguages(languages, primaryColor, 'list')}
              </div>
            )}

            {certifications.length > 0 && (
              <div>
                <h2 className="text-xs font-bold uppercase tracking-wider text-gray-900 mb-2">Certificaciones</h2>
                {renderCertifications(certifications, primaryColor)}
              </div>
            )}
          </div>
        </div>
      {renderCustomSections(customSections)}
      </div>
    </div>
  )
}

// Editorial template — oversized asymmetric name treatment, contact meta pushed to a narrow side column
function EditorialTemplate({ data, settings }: ResumePreviewProps) {
  const { personalInfo, summary, customSections, experiences, education, skills, languages, certifications, projects, sectionOrder } = data
  const primaryColor = settings.primaryColor
  const typo = getTypographyStyles(settings)

  const renderSection = (section: SectionType) => {
    switch (section) {
      case 'experience':
        if (experiences.length === 0) return null
        return (
          <div key={section} className="mb-8">
            <h2 className="text-sm font-medium text-gray-400 mb-4">Experiencia</h2>
            <div className="space-y-5">
              {experiences.map((exp) => (
                <div key={exp.id}>
                  <div className="flex justify-between items-baseline gap-4">
                    <h3 className="font-semibold text-gray-900">{exp.position || 'Cargo'}</h3>
                    <span className="text-xs text-gray-400 shrink-0">
                      {formatDate(exp.startDate)} – {exp.endDate ? formatDate(exp.endDate) : 'Presente'}
                    </span>
                  </div>
                  <p className="text-sm mt-0.5" style={{ color: primaryColor }}>{exp.company || 'Empresa'}</p>
                  {exp.description && <p className="text-sm text-gray-500 mt-2 leading-relaxed max-w-md whitespace-pre-line">{exp.description}</p>}
                </div>
              ))}
            </div>
          </div>
        )
      case 'education':
        if (education.length === 0) return null
        return (
          <div key={section} className="mb-8">
            <h2 className="text-sm font-medium text-gray-400 mb-4">Educación</h2>
            <div className="space-y-3">
              {education.map((edu) => (
                <div key={edu.id}>
                  <div className="flex justify-between items-baseline gap-4">
                    <h3 className="font-semibold text-gray-900">{edu.degree || 'Título'}</h3>
                    <span className="text-xs text-gray-400 shrink-0">{formatDate(edu.endDate) || formatDate(edu.startDate)}</span>
                  </div>
                  <p className="text-sm" style={{ color: primaryColor }}>{edu.institution || 'Institución'}</p>
                </div>
              ))}
            </div>
          </div>
        )
      case 'projects':
        if (projects.length === 0) return null
        return (
          <div key={section} className="mb-8">
            <h2 className="text-sm font-medium text-gray-400 mb-4">Proyectos</h2>
            {renderProjects(projects, primaryColor)}
          </div>
        )
      default:
        return null
    }
  }

  return (
    <div className="grid grid-cols-[minmax(0,1fr)_2.4fr] gap-10 p-10 bg-white h-full" style={{ fontFamily: typo.fontFamily, lineHeight: typo.lineHeight }}>
      <div className="pt-2">
        <div className="text-xs text-gray-400 space-y-1.5">
          {personalInfo.email && <p>{personalInfo.email}</p>}
          {personalInfo.phone && <p>{personalInfo.phone}</p>}
          {personalInfo.location && <p>{personalInfo.location}</p>}
          {personalInfo.website && <p>{personalInfo.website.replace(/^https?:\/\//, '')}</p>}
          {personalInfo.linkedin && <p>{personalInfo.linkedin.replace(/^https?:\/\//, '')}</p>}
        </div>

        {skills.length > 0 && (
          <div className="mt-8">
            <h2 className="text-sm font-medium text-gray-400 mb-3">Habilidades</h2>
            <div className="space-y-1.5">
              {skills.map((skill) => (
                <p key={skill} className="text-sm text-gray-700">{skill}</p>
              ))}
            </div>
          </div>
        )}

        {languages.length > 0 && (
          <div className="mt-8">
            <h2 className="text-sm font-medium text-gray-400 mb-3">Idiomas</h2>
            {renderLanguages(languages, primaryColor, 'list')}
          </div>
        )}

        {certifications.length > 0 && (
          <div className="mt-8">
            <h2 className="text-sm font-medium text-gray-400 mb-3">Certificaciones</h2>
            {renderCertifications(certifications, primaryColor)}
          </div>
        )}
      </div>

      <div>
        <h1
          className="font-bold text-gray-900 balance -ml-0.5"
          style={{ fontSize: '2.75rem', lineHeight: 1.05, letterSpacing: '-0.02em' }}
        >
          {personalInfo.fullName || 'Tu Nombre'}
        </h1>
        <p className="text-lg mt-2 mb-10" style={{ color: primaryColor }}>{personalInfo.jobTitle || 'Tu Cargo'}</p>
        {renderSummary(summary, { dark: true })}
        {sectionOrder.map(renderSection)}
        {renderCustomSections(customSections, { dark: true })}
      </div>
    </div>
  )
}

// Developer template — monospace, terminal-styled headers, tabular date alignment
function DeveloperTemplate({ data, settings }: ResumePreviewProps) {
  const { personalInfo, summary, customSections, experiences, education, skills, languages, certifications, projects, sectionOrder } = data
  const primaryColor = settings.primaryColor
  const typo = getTypographyStyles(settings)

  const promptHeader = (label: string) => (
    <h2 className="text-xs mb-3 flex items-center gap-2">
      <span style={{ color: primaryColor }}>$</span>
      <span className="text-gray-300">{label}</span>
    </h2>
  )

  const renderSection = (section: SectionType) => {
    switch (section) {
      case 'experience':
        if (experiences.length === 0) return null
        return (
          <div key={section} className="mb-6">
            {promptHeader('experiencia --all')}
            <div className="space-y-4">
              {experiences.map((exp) => (
                <div key={exp.id} className="pl-4 border-l" style={{ borderColor: primaryColor + '50' }}>
                  <div className="flex justify-between items-baseline gap-3">
                    <h3 className="text-sm text-gray-100">{exp.position || 'cargo'}</h3>
                    <span className="text-[11px] text-gray-500 shrink-0">
                      {formatDate(exp.startDate)}..{exp.endDate ? formatDate(exp.endDate) : 'HEAD'}
                    </span>
                  </div>
                  <p className="text-xs" style={{ color: primaryColor }}>{exp.company || 'empresa'}</p>
                  {exp.description && <p className="text-xs text-gray-400 mt-1.5 leading-relaxed whitespace-pre-line">{'// '}{exp.description}</p>}
                </div>
              ))}
            </div>
          </div>
        )
      case 'education':
        if (education.length === 0) return null
        return (
          <div key={section} className="mb-6">
            {promptHeader('educacion --all')}
            <div className="space-y-2">
              {education.map((edu) => (
                <div key={edu.id} className="flex justify-between items-baseline gap-3 pl-4">
                  <div>
                    <span className="text-sm text-gray-100">{edu.degree || 'titulo'}</span>
                    <span className="text-xs text-gray-500"> · {edu.institution || 'institucion'}</span>
                  </div>
                  <span className="text-[11px] text-gray-500 shrink-0">{formatDate(edu.endDate) || formatDate(edu.startDate)}</span>
                </div>
              ))}
            </div>
          </div>
        )
      case 'skills':
        if (skills.length === 0) return null
        return (
          <div key={section} className="mb-6">
            {promptHeader('skills --list')}
            <div className="flex flex-wrap gap-2 pl-4">
              {skills.map((skill) => (
                <span key={skill} className="px-2 py-0.5 text-xs rounded-sm border" style={{ borderColor: primaryColor + '60', color: primaryColor }}>
                  {skill}
                </span>
              ))}
            </div>
          </div>
        )
      case 'languages':
        if (languages.length === 0) return null
        return (
          <div key={section} className="mb-6 pl-4">
            {promptHeader('idiomas --list')}
            <div className="space-y-1">
              {languages.map((lang) => (
                <p key={lang.id} className="text-xs text-gray-300">{lang.name}: <span style={{ color: primaryColor }}>{lang.level}</span></p>
              ))}
            </div>
          </div>
        )
      case 'certifications':
        if (certifications.length === 0) return null
        return (
          <div key={section} className="mb-6 pl-4">
            {promptHeader('certificaciones --list')}
            {renderCertifications(certifications, primaryColor)}
          </div>
        )
      case 'projects':
        if (projects.length === 0) return null
        return (
          <div key={section} className="mb-6 pl-4">
            {promptHeader('proyectos --list')}
            {renderProjects(projects, primaryColor)}
          </div>
        )
      default:
        return null
    }
  }

  return (
    <div
      className="p-8 h-full bg-gray-950 text-gray-300"
      style={{ fontFamily: 'ui-monospace, SFMono-Regular, monospace', lineHeight: typo.lineHeight, fontSize: typo.fontSize.base }}
    >
      <div className="mb-6">
        <p className="text-xs text-gray-500">~/curriculum</p>
        <h1 className="font-bold text-gray-50" style={{ fontSize: typo.fontSize.heading }}>
          {personalInfo.fullName || 'tu_nombre'}
        </h1>
        <p className="mt-1" style={{ color: primaryColor, fontSize: typo.fontSize.subheading }}>{personalInfo.jobTitle || 'tu_cargo'}</p>
        <div className="flex flex-wrap gap-x-4 gap-y-1 mt-3 text-xs text-gray-500">
          {personalInfo.email && <span>{personalInfo.email}</span>}
          {personalInfo.phone && <span>{personalInfo.phone}</span>}
          {personalInfo.location && <span>{personalInfo.location}</span>}
        </div>
      </div>
      {renderSummary(summary)}
      {sectionOrder.map(renderSection)}
      {renderCustomSections(customSections)}
    </div>
  )
}

// Infographic template — real language-level bars (CEFR), skill tag cloud, square certification badges
const LANGUAGE_LEVEL_PERCENT: Record<string, number> = {
  A1: 16, A2: 33, B1: 50, B2: 66, C1: 83, C2: 100, Nativo: 100,
}

function InfographicTemplate({ data, settings }: ResumePreviewProps) {
  const { personalInfo, summary, customSections, experiences, education, skills, languages, certifications, projects, sectionOrder } = data
  const primaryColor = settings.primaryColor
  const typo = getTypographyStyles(settings)

  const renderMain = (section: SectionType) => {
    switch (section) {
      case 'experience':
        if (experiences.length === 0) return null
        return (
          <div key={section} className="mb-5">
            <h2 className="text-sm font-semibold text-gray-900 mb-3">Experiencia</h2>
            <div className="space-y-3">
              {experiences.map((exp) => (
                <div key={exp.id}>
                  <div className="flex justify-between items-baseline">
                    <h3 className="font-medium text-sm text-gray-900">{exp.position || 'Cargo'}</h3>
                    <span className="text-xs text-gray-400 shrink-0 ml-2">
                      {formatDate(exp.startDate)} - {exp.endDate ? formatDate(exp.endDate) : 'Presente'}
                    </span>
                  </div>
                  <p className="text-sm text-gray-600">{exp.company || 'Empresa'}</p>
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
            <h2 className="text-sm font-semibold text-gray-900 mb-3">Educación</h2>
            <div className="space-y-2">
              {education.map((edu) => (
                <div key={edu.id} className="flex justify-between items-baseline">
                  <div>
                    <span className="font-medium text-sm text-gray-900">{edu.degree || 'Título'}</span>
                    <span className="text-sm text-gray-500"> — {edu.institution || 'Institución'}</span>
                  </div>
                  <span className="text-xs text-gray-400 shrink-0">{formatDate(edu.endDate) || formatDate(edu.startDate)}</span>
                </div>
              ))}
            </div>
          </div>
        )
      case 'projects':
        if (projects.length === 0) return null
        return (
          <div key={section} className="mb-5">
            <h2 className="text-sm font-semibold text-gray-900 mb-3">Proyectos</h2>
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
            <img src={personalInfo.photo} alt="Profile" className="w-full h-full object-cover" />
          </div>
        )}
        <div>
          <h1 className="font-bold text-gray-900 balance" style={{ fontSize: typo.fontSize.heading }}>{personalInfo.fullName || 'Tu Nombre'}</h1>
          <p className="text-gray-600" style={{ fontSize: typo.fontSize.subheading }}>{personalInfo.jobTitle || 'Tu Cargo'}</p>
          <div className="flex flex-wrap gap-x-3 gap-y-1 mt-1.5 text-xs text-gray-500">
            {personalInfo.email && <span>{personalInfo.email}</span>}
            {personalInfo.phone && <span>{personalInfo.phone}</span>}
            {personalInfo.location && <span>{personalInfo.location}</span>}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-6">
        <div className="col-span-2">{renderSummary(summary)}{sectionOrder.map(renderMain)}{renderCustomSections(customSections)}</div>

        <div className="space-y-5">
          {languages.length > 0 && (
            <div>
              <h2 className="text-sm font-semibold text-gray-900 mb-3">Idiomas</h2>
              <div className="space-y-2.5">
                {languages.map((lang) => (
                  <div key={lang.id}>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="font-medium text-gray-800">{lang.name}</span>
                      <span className="text-gray-400">{lang.level}</span>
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
              <h2 className="text-sm font-semibold text-gray-900 mb-3">Habilidades</h2>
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
              <h2 className="text-sm font-semibold text-gray-900 mb-3">Certificaciones</h2>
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

// Duotone template — angled two-tone header, asymmetric content grid
function DuotoneTemplate({ data, settings }: ResumePreviewProps) {
  const { personalInfo, summary, customSections, experiences, education, skills, languages, certifications, projects } = data
  const primaryColor = settings.primaryColor
  const typo = getTypographyStyles(settings)

  return (
    <div className="h-full bg-white" style={{ fontFamily: typo.fontFamily, lineHeight: typo.lineHeight }}>
      <div className="relative h-28 overflow-hidden" style={{ backgroundColor: primaryColor + '18' }}>
        <div
          className="absolute inset-y-0 left-0 w-2/3"
          style={{ backgroundColor: primaryColor, clipPath: 'polygon(0 0, 100% 0, 82% 100%, 0 100%)' }}
        />
        <div className="relative h-full flex flex-col justify-center pl-8 pr-[40%] text-white">
          <h1 className="font-bold balance" style={{ fontSize: typo.fontSize.heading }}>{personalInfo.fullName || 'Tu Nombre'}</h1>
          <p className="opacity-90 mt-0.5" style={{ fontSize: typo.fontSize.subheading }}>{personalInfo.jobTitle || 'Tu Cargo'}</p>
        </div>
        <div className="absolute right-6 top-0 bottom-0 flex flex-col justify-center items-end text-right text-xs text-gray-600 gap-1">
          {personalInfo.email && <span>{personalInfo.email}</span>}
          {personalInfo.phone && <span>{personalInfo.phone}</span>}
          {personalInfo.location && <span>{personalInfo.location}</span>}
        </div>
      </div>

      {renderSummary(summary)}
      <div className="grid grid-cols-5 gap-6 p-7">
        <div className="col-span-3 space-y-5">
          {experiences.length > 0 && (
            <div>
              <h2 className="text-sm font-bold text-gray-900 mb-3">Experiencia</h2>
              <div className="space-y-3 text-xs">
                {experiences.map((exp) => (
                  <div key={exp.id}>
                    <div className="flex justify-between items-baseline">
                      <h3 className="font-semibold text-gray-900">{exp.position || 'Cargo'}</h3>
                      <span className="text-gray-400 shrink-0 ml-2">{formatDate(exp.startDate)} - {exp.endDate ? formatDate(exp.endDate) : 'Presente'}</span>
                    </div>
                    <p style={{ color: primaryColor }}>{exp.company || 'Empresa'}</p>
                    {exp.description && <p className="text-gray-500 mt-1 leading-relaxed whitespace-pre-line">{exp.description}</p>}
                  </div>
                ))}
              </div>
            </div>
          )}

          {projects.length > 0 && (
            <div>
              <h2 className="text-sm font-bold text-gray-900 mb-3">Proyectos</h2>
              {renderProjects(projects, primaryColor)}
            </div>
          )}
        </div>

        <div className="col-span-2 space-y-5">
          {education.length > 0 && (
            <div>
              <h2 className="text-sm font-bold text-gray-900 mb-2">Educación</h2>
              <div className="space-y-2 text-xs">
                {education.map((edu) => (
                  <div key={edu.id}>
                    <p className="font-semibold text-gray-900">{edu.degree || 'Título'}</p>
                    <p className="text-gray-500">{edu.institution || 'Institución'}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {skills.length > 0 && (
            <div>
              <h2 className="text-sm font-bold text-gray-900 mb-2">Habilidades</h2>
              <div className="flex flex-wrap gap-1">
                {skills.map((skill) => (
                  <span key={skill} className="px-2 py-0.5 text-xs rounded-[3px] text-white" style={{ backgroundColor: primaryColor }}>{skill}</span>
                ))}
              </div>
            </div>
          )}

          {languages.length > 0 && (
            <div>
              <h2 className="text-sm font-bold text-gray-900 mb-2">Idiomas</h2>
              {renderLanguages(languages, primaryColor, 'list')}
            </div>
          )}

          {certifications.length > 0 && (
            <div>
              <h2 className="text-sm font-bold text-gray-900 mb-2">Certificaciones</h2>
              {renderCertifications(certifications, primaryColor)}
            </div>
          )}
        </div>
      </div>
      <div className="px-7 pb-7">{renderCustomSections(customSections)}</div>
    </div>
  )
}

// ATS Básico — single column, no color, no icons/tables/graphics: maximum parser compatibility
function ATSBasicTemplate({ data, settings }: ResumePreviewProps) {
  const { personalInfo, summary, customSections, experiences, education, skills, languages, certifications, projects, sectionOrder } = data
  const typo = getTypographyStyles(settings)

  const sectionHeader = (title: string) => (
    <h2 className="text-xs font-bold uppercase tracking-wide text-black border-b border-black pb-1 mb-2">{title}</h2>
  )

  const renderSection = (section: SectionType) => {
    switch (section) {
      case 'experience':
        if (experiences.length === 0) return null
        return (
          <div key={section} className="mb-4">
            {sectionHeader('Experiencia')}
            <div className="space-y-3">
              {experiences.map((exp) => (
                <div key={exp.id}>
                  <p className="font-bold text-black">{exp.position || 'Cargo'} - {exp.company || 'Empresa'}</p>
                  <p className="text-black">{formatDate(exp.startDate)} - {exp.endDate ? formatDate(exp.endDate) : 'Presente'}</p>
                  {exp.description && <p className="text-black mt-1 whitespace-pre-line">{exp.description}</p>}
                </div>
              ))}
            </div>
          </div>
        )
      case 'education':
        if (education.length === 0) return null
        return (
          <div key={section} className="mb-4">
            {sectionHeader('Educación')}
            <div className="space-y-2">
              {education.map((edu) => (
                <div key={edu.id}>
                  <p className="font-bold text-black">{edu.degree || 'Título'} - {edu.institution || 'Institución'}</p>
                  <p className="text-black">{formatDate(edu.startDate)} - {edu.endDate ? formatDate(edu.endDate) : 'Presente'}</p>
                </div>
              ))}
            </div>
          </div>
        )
      case 'skills':
        if (skills.length === 0) return null
        return (
          <div key={section} className="mb-4">
            {sectionHeader('Habilidades')}
            <p className="text-black">{skills.join(', ')}</p>
          </div>
        )
      case 'languages':
        if (languages.length === 0) return null
        return (
          <div key={section} className="mb-4">
            {sectionHeader('Idiomas')}
            <p className="text-black">{languages.map((l) => `${l.name} (${l.level})`).join(', ')}</p>
          </div>
        )
      case 'certifications':
        if (certifications.length === 0) return null
        return (
          <div key={section} className="mb-4">
            {sectionHeader('Certificaciones')}
            <div className="space-y-1">
              {certifications.map((cert) => (
                <p key={cert.id} className="text-black">
                  {cert.name} - {cert.issuer}{cert.date && `, ${formatDate(cert.date)}`}
                </p>
              ))}
            </div>
          </div>
        )
      case 'projects':
        if (projects.length === 0) return null
        return (
          <div key={section} className="mb-4">
            {sectionHeader('Proyectos')}
            <div className="space-y-2">
              {projects.map((proj) => (
                <div key={proj.id}>
                  <p className="font-bold text-black">{proj.name}</p>
                  {proj.description && <p className="text-black whitespace-pre-line">{proj.description}</p>}
                </div>
              ))}
            </div>
          </div>
        )
      default:
        return null
    }
  }

  return (
    <div
      className="p-8 bg-white h-full text-black"
      style={{ fontFamily: typo.fontFamily, lineHeight: typo.lineHeight, fontSize: typo.fontSize.base }}
    >
      <div className="mb-4">
        <h1 className="font-bold text-black" style={{ fontSize: typo.fontSize.heading }}>
          {personalInfo.fullName || 'Tu Nombre'}
        </h1>
        <p className="text-black" style={{ fontSize: typo.fontSize.subheading }}>{personalInfo.jobTitle || 'Tu Cargo'}</p>
        <p className="text-black mt-1">
          {[personalInfo.email, personalInfo.phone, personalInfo.location, personalInfo.linkedin]
            .filter(Boolean)
            .join(' | ')}
        </p>
      </div>
      {renderSummary(summary)}
      {sectionOrder.map(renderSection)}
      {renderCustomSections(customSections)}
    </div>
  )
}

// ATS Plus — same parser-safe single column as ATS Básico, with primaryColor limited to the name and one rule
function ATSPlusTemplate({ data, settings }: ResumePreviewProps) {
  const { personalInfo, summary, customSections, experiences, education, skills, languages, certifications, projects, sectionOrder } = data
  const primaryColor = settings.primaryColor
  const typo = getTypographyStyles(settings)

  const sectionHeader = (title: string) => (
    <h2 className="text-xs font-bold uppercase tracking-wide text-gray-900 mb-2">{title}</h2>
  )

  const renderSection = (section: SectionType) => {
    switch (section) {
      case 'experience':
        if (experiences.length === 0) return null
        return (
          <div key={section} className="mb-4">
            {sectionHeader('Experiencia')}
            <div className="space-y-3">
              {experiences.map((exp) => (
                <div key={exp.id}>
                  <p className="font-bold text-gray-900">{exp.position || 'Cargo'} - {exp.company || 'Empresa'}</p>
                  <p className="text-gray-500">{formatDate(exp.startDate)} - {exp.endDate ? formatDate(exp.endDate) : 'Presente'}</p>
                  {exp.description && <p className="text-gray-700 mt-1 whitespace-pre-line">{exp.description}</p>}
                </div>
              ))}
            </div>
          </div>
        )
      case 'education':
        if (education.length === 0) return null
        return (
          <div key={section} className="mb-4">
            {sectionHeader('Educación')}
            <div className="space-y-2">
              {education.map((edu) => (
                <div key={edu.id}>
                  <p className="font-bold text-gray-900">{edu.degree || 'Título'} - {edu.institution || 'Institución'}</p>
                  <p className="text-gray-500">{formatDate(edu.startDate)} - {edu.endDate ? formatDate(edu.endDate) : 'Presente'}</p>
                </div>
              ))}
            </div>
          </div>
        )
      case 'skills':
        if (skills.length === 0) return null
        return (
          <div key={section} className="mb-4">
            {sectionHeader('Habilidades')}
            <p className="text-gray-700">{skills.join(', ')}</p>
          </div>
        )
      case 'languages':
        if (languages.length === 0) return null
        return (
          <div key={section} className="mb-4">
            {sectionHeader('Idiomas')}
            <p className="text-gray-700">{languages.map((l) => `${l.name} (${l.level})`).join(', ')}</p>
          </div>
        )
      case 'certifications':
        if (certifications.length === 0) return null
        return (
          <div key={section} className="mb-4">
            {sectionHeader('Certificaciones')}
            <div className="space-y-1">
              {certifications.map((cert) => (
                <p key={cert.id} className="text-gray-700">
                  {cert.name} - {cert.issuer}{cert.date && `, ${formatDate(cert.date)}`}
                </p>
              ))}
            </div>
          </div>
        )
      case 'projects':
        if (projects.length === 0) return null
        return (
          <div key={section} className="mb-4">
            {sectionHeader('Proyectos')}
            <div className="space-y-2">
              {projects.map((proj) => (
                <div key={proj.id}>
                  <p className="font-bold text-gray-900">{proj.name}</p>
                  {proj.description && <p className="text-gray-700 whitespace-pre-line">{proj.description}</p>}
                </div>
              ))}
            </div>
          </div>
        )
      default:
        return null
    }
  }

  return (
    <div
      className="p-8 bg-white h-full"
      style={{ fontFamily: typo.fontFamily, lineHeight: typo.lineHeight, fontSize: typo.fontSize.base }}
    >
      <div className="mb-4 pb-3" style={{ borderBottom: `2px solid ${primaryColor}` }}>
        <h1 className="font-bold" style={{ fontSize: typo.fontSize.heading, color: primaryColor }}>
          {personalInfo.fullName || 'Tu Nombre'}
        </h1>
        <p className="text-gray-700" style={{ fontSize: typo.fontSize.subheading }}>{personalInfo.jobTitle || 'Tu Cargo'}</p>
        <p className="text-gray-500 mt-1">
          {[personalInfo.email, personalInfo.phone, personalInfo.location, personalInfo.linkedin]
            .filter(Boolean)
            .join(' | ')}
        </p>
      </div>
      {renderSummary(summary)}
      {sectionOrder.map(renderSection)}
      {renderCustomSections(customSections)}
    </div>
  )
}

// Monocromo — pure black and white, ignores primaryColor entirely; conservative for banca/gobierno/derecho
function MonochromeTemplate({ data, settings }: ResumePreviewProps) {
  const { personalInfo, summary, customSections, experiences, education, skills, languages, certifications, projects, sectionOrder } = data
  const typo = getTypographyStyles(settings)

  const sectionHeader = (title: string) => (
    <h2 className="text-xs font-semibold uppercase tracking-[0.2em] text-gray-500 mb-2">{title}</h2>
  )

  const renderSection = (section: SectionType) => {
    switch (section) {
      case 'experience':
        if (experiences.length === 0) return null
        return (
          <div key={section} className="mb-5">
            {sectionHeader('Experiencia')}
            <div className="space-y-3">
              {experiences.map((exp) => (
                <div key={exp.id} className="flex justify-between items-baseline gap-3">
                  <div>
                    <p className="font-semibold text-gray-900">{exp.position || 'Cargo'}</p>
                    <p className="text-gray-600 italic">{exp.company || 'Empresa'}</p>
                    {exp.description && <p className="text-gray-500 mt-1 max-w-md whitespace-pre-line">{exp.description}</p>}
                  </div>
                  <span className="text-gray-400 shrink-0">
                    {formatDate(exp.startDate)} - {exp.endDate ? formatDate(exp.endDate) : 'Presente'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )
      case 'education':
        if (education.length === 0) return null
        return (
          <div key={section} className="mb-5">
            {sectionHeader('Educación')}
            <div className="space-y-2">
              {education.map((edu) => (
                <div key={edu.id} className="flex justify-between items-baseline gap-3">
                  <div>
                    <p className="font-semibold text-gray-900">{edu.degree || 'Título'}</p>
                    <p className="text-gray-600 italic">{edu.institution || 'Institución'}</p>
                  </div>
                  <span className="text-gray-400 shrink-0">{formatDate(edu.endDate) || formatDate(edu.startDate)}</span>
                </div>
              ))}
            </div>
          </div>
        )
      case 'skills':
        if (skills.length === 0) return null
        return (
          <div key={section} className="mb-5">
            {sectionHeader('Habilidades')}
            <p className="text-gray-700">{skills.join(' · ')}</p>
          </div>
        )
      case 'languages':
        if (languages.length === 0) return null
        return (
          <div key={section} className="mb-5">
            {sectionHeader('Idiomas')}
            {renderLanguages(languages, '#111827', 'list')}
          </div>
        )
      case 'certifications':
        if (certifications.length === 0) return null
        return (
          <div key={section} className="mb-5">
            {sectionHeader('Certificaciones')}
            {renderCertifications(certifications, '#111827')}
          </div>
        )
      case 'projects':
        if (projects.length === 0) return null
        return (
          <div key={section} className="mb-5">
            {sectionHeader('Proyectos')}
            <div className="space-y-2">
              {projects.map((proj) => (
                <div key={proj.id}>
                  <p className="font-semibold text-gray-900">{proj.name}</p>
                  {proj.description && <p className="text-gray-500 whitespace-pre-line">{proj.description}</p>}
                </div>
              ))}
            </div>
          </div>
        )
      default:
        return null
    }
  }

  return (
    <div className="p-10 bg-white h-full" style={{ fontFamily: typo.fontFamily, lineHeight: typo.lineHeight, fontSize: typo.fontSize.base }}>
      <div className="text-center mb-6 pb-4 border-b border-gray-300">
        <h1 className="font-semibold text-gray-900" style={{ fontSize: typo.fontSize.heading }}>
          {personalInfo.fullName || 'Tu Nombre'}
        </h1>
        <p className="text-gray-500 uppercase tracking-[0.2em] mt-1" style={{ fontSize: typo.fontSize.subheading }}>
          {personalInfo.jobTitle || 'Tu Cargo'}
        </p>
        <p className="text-gray-400 mt-2">
          {[personalInfo.email, personalInfo.phone, personalInfo.location].filter(Boolean).join('   ·   ')}
        </p>
      </div>
      {renderSummary(summary, { center: true })}
      {sectionOrder.map(renderSection)}
      {renderCustomSections(customSections, { center: true })}
    </div>
  )
}

// ATS Compacto — single column, ATS-safe, denser spacing for senior profiles with a lot of experience
function ATSCompactTemplate({ data, settings }: ResumePreviewProps) {
  const { personalInfo, summary, customSections, experiences, education, skills, languages, certifications, projects, sectionOrder } = data
  const primaryColor = settings.primaryColor
  const typo = getTypographyStyles(settings)

  const sectionHeader = (title: string) => (
    <h2 className="text-[11px] font-bold uppercase tracking-wide mb-1.5" style={{ color: primaryColor }}>{title}</h2>
  )

  const renderSection = (section: SectionType) => {
    switch (section) {
      case 'experience':
        if (experiences.length === 0) return null
        return (
          <div key={section} className="mb-2.5">
            {sectionHeader('Experiencia')}
            <div className="space-y-1.5">
              {experiences.map((exp) => (
                <div key={exp.id}>
                  <p className="font-bold text-gray-900">
                    {exp.position || 'Cargo'} - {exp.company || 'Empresa'}
                    <span className="font-normal text-gray-500"> ({formatDate(exp.startDate)} - {exp.endDate ? formatDate(exp.endDate) : 'Presente'})</span>
                  </p>
                  {exp.description && <p className="text-gray-600 whitespace-pre-line">{exp.description}</p>}
                </div>
              ))}
            </div>
          </div>
        )
      case 'education':
        if (education.length === 0) return null
        return (
          <div key={section} className="mb-2.5">
            {sectionHeader('Educación')}
            <div className="space-y-1">
              {education.map((edu) => (
                <p key={edu.id} className="text-gray-900">
                  <span className="font-bold">{edu.degree || 'Título'}</span> - {edu.institution || 'Institución'}
                  <span className="text-gray-500"> ({formatDate(edu.endDate) || formatDate(edu.startDate)})</span>
                </p>
              ))}
            </div>
          </div>
        )
      case 'skills':
        if (skills.length === 0) return null
        return (
          <div key={section} className="mb-2.5">
            {sectionHeader('Habilidades')}
            <p className="text-gray-700">{skills.join(', ')}</p>
          </div>
        )
      case 'languages':
        if (languages.length === 0) return null
        return (
          <div key={section} className="mb-2.5">
            {sectionHeader('Idiomas')}
            <p className="text-gray-700">{languages.map((l) => `${l.name} (${l.level})`).join(', ')}</p>
          </div>
        )
      case 'certifications':
        if (certifications.length === 0) return null
        return (
          <div key={section} className="mb-2.5">
            {sectionHeader('Certificaciones')}
            <p className="text-gray-700">{certifications.map((c) => `${c.name} - ${c.issuer}`).join('; ')}</p>
          </div>
        )
      case 'projects':
        if (projects.length === 0) return null
        return (
          <div key={section} className="mb-2.5">
            {sectionHeader('Proyectos')}
            <div className="space-y-1">
              {projects.map((proj) => (
                <p key={proj.id} className="text-gray-700">
                  <span className="font-bold text-gray-900">{proj.name}</span>
                  {proj.description && ` - ${proj.description}`}
                </p>
              ))}
            </div>
          </div>
        )
      default:
        return null
    }
  }

  return (
    <div
      className="p-6 bg-white h-full"
      style={{ fontFamily: typo.fontFamily, lineHeight: typo.lineHeight, fontSize: typo.fontSize.base }}
    >
      <div className="mb-3">
        <h1 className="font-bold text-gray-900" style={{ fontSize: typo.fontSize.heading }}>
          {personalInfo.fullName || 'Tu Nombre'}
        </h1>
        <p className="text-gray-600">
          {personalInfo.jobTitle || 'Tu Cargo'} — {[personalInfo.email, personalInfo.phone, personalInfo.location].filter(Boolean).join(' | ')}
        </p>
      </div>
      {renderSummary(summary)}
      {sectionOrder.map(renderSection)}
      {renderCustomSections(customSections)}
    </div>
  )
}

// Suizo — strict grid, dates in a fixed column, thick color bar; structure over decoration
function SwissTemplate({ data, settings }: ResumePreviewProps) {
  const { personalInfo, summary, customSections, experiences, education, skills, languages, certifications, projects, sectionOrder } = data
  const primaryColor = settings.primaryColor
  const typo = getTypographyStyles(settings)

  const sectionHeader = (title: string) => (
    <h2 className="text-xs font-bold uppercase tracking-[0.15em] text-gray-400 mb-3">{title}</h2>
  )

  const renderSection = (section: SectionType) => {
    switch (section) {
      case 'experience':
        if (experiences.length === 0) return null
        return (
          <div key={section} className="mb-6">
            {sectionHeader('Experiencia')}
            <div className="space-y-4">
              {experiences.map((exp) => (
                <div key={exp.id} className="grid grid-cols-[90px_1fr] gap-4">
                  <span className="text-gray-400">
                    {formatDate(exp.startDate)}—{exp.endDate ? formatDate(exp.endDate) : 'Presente'}
                  </span>
                  <div>
                    <p className="font-semibold text-gray-900">{exp.position || 'Cargo'}</p>
                    <p className="text-gray-600">{exp.company || 'Empresa'}</p>
                    {exp.description && <p className="text-gray-500 mt-1 whitespace-pre-line">{exp.description}</p>}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )
      case 'education':
        if (education.length === 0) return null
        return (
          <div key={section} className="mb-6">
            {sectionHeader('Educación')}
            <div className="space-y-3">
              {education.map((edu) => (
                <div key={edu.id} className="grid grid-cols-[90px_1fr] gap-4">
                  <span className="text-gray-400">{formatDate(edu.endDate) || formatDate(edu.startDate)}</span>
                  <div>
                    <p className="font-semibold text-gray-900">{edu.degree || 'Título'}</p>
                    <p className="text-gray-600">{edu.institution || 'Institución'}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )
      case 'skills':
        if (skills.length === 0) return null
        return (
          <div key={section} className="mb-6">
            {sectionHeader('Habilidades')}
            <p className="text-gray-700">{skills.join(' · ')}</p>
          </div>
        )
      case 'languages':
        if (languages.length === 0) return null
        return (
          <div key={section} className="mb-6">
            {sectionHeader('Idiomas')}
            {renderLanguages(languages, primaryColor)}
          </div>
        )
      case 'certifications':
        if (certifications.length === 0) return null
        return (
          <div key={section} className="mb-6">
            {sectionHeader('Certificaciones')}
            {renderCertifications(certifications, primaryColor)}
          </div>
        )
      case 'projects':
        if (projects.length === 0) return null
        return (
          <div key={section} className="mb-6">
            {sectionHeader('Proyectos')}
            {renderProjects(projects, primaryColor)}
          </div>
        )
      default:
        return null
    }
  }

  return (
    <div className="p-9 bg-white h-full" style={{ fontFamily: typo.fontFamily, lineHeight: typo.lineHeight, fontSize: typo.fontSize.base }}>
      <div className="grid grid-cols-[1fr_auto] items-end gap-4">
        <h1 className="font-bold text-gray-900 uppercase tracking-tight" style={{ fontSize: typo.fontSize.heading }}>
          {personalInfo.fullName || 'Tu Nombre'}
        </h1>
        <div className="text-right text-gray-500">
          {personalInfo.email && <p>{personalInfo.email}</p>}
          {personalInfo.phone && <p>{personalInfo.phone}</p>}
        </div>
      </div>
      <p className="text-gray-600 mb-3" style={{ fontSize: typo.fontSize.subheading }}>{personalInfo.jobTitle || 'Tu Cargo'}</p>
      <div className="h-1 w-full mb-6" style={{ backgroundColor: primaryColor }} />
      {renderSummary(summary)}
      {sectionOrder.map(renderSection)}
      {renderCustomSections(customSections)}
    </div>
  )
}

// Sidebar Oscuro — sidebar is always dark neutral, never tinted by primaryColor (unlike Moderno)
function DarkSidebarTemplate({ data, settings }: ResumePreviewProps) {
  const { personalInfo, summary, customSections, experiences, education, skills, languages, certifications, projects } = data
  const primaryColor = settings.primaryColor
  const typo = getTypographyStyles(settings)

  return (
    <div className="h-full flex bg-white" style={{ fontFamily: typo.fontFamily, lineHeight: typo.lineHeight }}>
      <div className="w-1/3 bg-gray-900 text-white p-5">
        {personalInfo.photo && (
          <div className="w-20 h-20 rounded-full overflow-hidden mx-auto mb-4 border-2" style={{ borderColor: primaryColor }}>
            <img src={personalInfo.photo} alt="Profile" className="w-full h-full object-cover" />
          </div>
        )}
        <div className="space-y-4 text-xs">
          <div>
            <h3 className="font-bold uppercase tracking-wider mb-2" style={{ color: primaryColor }}>Contacto</h3>
            <div className="space-y-1 text-gray-300">
              {personalInfo.email && <p>{personalInfo.email}</p>}
              {personalInfo.phone && <p>{personalInfo.phone}</p>}
              {personalInfo.location && <p>{personalInfo.location}</p>}
            </div>
          </div>
          {skills.length > 0 && (
            <div>
              <h3 className="font-bold uppercase tracking-wider mb-2" style={{ color: primaryColor }}>Habilidades</h3>
              <div className="flex flex-wrap gap-1">
                {skills.map((skill) => (
                  <span key={skill} className="px-2 py-0.5 rounded bg-white/10 text-gray-200">{skill}</span>
                ))}
              </div>
            </div>
          )}
          {languages.length > 0 && (
            <div>
              <h3 className="font-bold uppercase tracking-wider mb-2" style={{ color: primaryColor }}>Idiomas</h3>
              <div className="space-y-1 text-gray-300">
                {languages.map((lang) => (
                  <p key={lang.id}>{lang.name} - {lang.level}</p>
                ))}
              </div>
            </div>
          )}
          {certifications.length > 0 && (
            <div>
              <h3 className="font-bold uppercase tracking-wider mb-2" style={{ color: primaryColor }}>Certificaciones</h3>
              <div className="space-y-2 text-gray-300">
                {certifications.map((cert) => (
                  <div key={cert.id}>
                    <p className="font-medium text-gray-100">{cert.name}</p>
                    <p className="text-gray-400">{cert.issuer}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="flex-1 p-6">
        <h1 className="text-xl font-bold text-gray-900">{personalInfo.fullName || 'Tu Nombre'}</h1>
        <p className="text-sm mb-4" style={{ color: primaryColor }}>{personalInfo.jobTitle || 'Tu Cargo'}</p>

        {renderSummary(summary)}
        {experiences.length > 0 && (
          <div className="mb-5">
            <h2 className="text-sm font-bold uppercase tracking-wider text-gray-900 mb-3 pb-1 border-b">Experiencia</h2>
            <div className="space-y-3 text-xs">
              {experiences.map((exp) => (
                <div key={exp.id}>
                  <div className="flex justify-between items-baseline">
                    <h3 className="font-semibold text-gray-900">{exp.position}</h3>
                    <span className="text-gray-400">{formatDate(exp.startDate)} - {exp.endDate ? formatDate(exp.endDate) : 'Presente'}</span>
                  </div>
                  <p style={{ color: primaryColor }}>{exp.company}</p>
                  {exp.description && <p className="text-gray-500 mt-1 leading-relaxed whitespace-pre-line">{exp.description}</p>}
                </div>
              ))}
            </div>
          </div>
        )}

        {education.length > 0 && (
          <div className="mb-5">
            <h2 className="text-sm font-bold uppercase tracking-wider text-gray-900 mb-3 pb-1 border-b">Educación</h2>
            <div className="space-y-2 text-xs">
              {education.map((edu) => (
                <div key={edu.id}>
                  <div className="flex justify-between items-baseline">
                    <h3 className="font-semibold text-gray-900">{edu.degree}</h3>
                    <span className="text-gray-400">{formatDate(edu.endDate) || formatDate(edu.startDate)}</span>
                  </div>
                  <p style={{ color: primaryColor }}>{edu.institution}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {projects.length > 0 && (
          <div>
            <h2 className="text-sm font-bold uppercase tracking-wider text-gray-900 mb-3 pb-1 border-b">Proyectos</h2>
            {renderProjects(projects, primaryColor)}
          </div>
        )}
        {renderCustomSections(customSections)}
      </div>
    </div>
  )
}

// Banner Fotografico — full-width photo header for roles where a personal image matters
function PhotoBannerTemplate({ data, settings }: ResumePreviewProps) {
  const { personalInfo, summary, customSections, experiences, education, skills, languages, certifications, projects, sectionOrder } = data
  const primaryColor = settings.primaryColor
  const typo = getTypographyStyles(settings)

  const renderSection = (section: SectionType) => {
    switch (section) {
      case 'experience':
        if (experiences.length === 0) return null
        return (
          <div key={section} className="mb-5">
            <h2 className="text-sm font-bold text-gray-900 mb-3 pb-1 border-b">Experiencia</h2>
            <div className="space-y-3 text-xs">
              {experiences.map((exp) => (
                <div key={exp.id}>
                  <div className="flex justify-between items-baseline">
                    <h3 className="font-semibold text-gray-900">{exp.position || 'Cargo'}</h3>
                    <span className="text-gray-400">{formatDate(exp.startDate)} - {exp.endDate ? formatDate(exp.endDate) : 'Presente'}</span>
                  </div>
                  <p style={{ color: primaryColor }}>{exp.company || 'Empresa'}</p>
                  {exp.description && <p className="text-gray-500 mt-1 leading-relaxed whitespace-pre-line">{exp.description}</p>}
                </div>
              ))}
            </div>
          </div>
        )
      case 'education':
        if (education.length === 0) return null
        return (
          <div key={section} className="mb-5">
            <h2 className="text-sm font-bold text-gray-900 mb-3 pb-1 border-b">Educación</h2>
            <div className="space-y-2 text-xs">
              {education.map((edu) => (
                <div key={edu.id} className="flex justify-between items-baseline">
                  <div>
                    <span className="font-semibold text-gray-900">{edu.degree || 'Título'}</span>
                    <span className="text-gray-500"> — {edu.institution || 'Institución'}</span>
                  </div>
                  <span className="text-gray-400 shrink-0">{formatDate(edu.endDate) || formatDate(edu.startDate)}</span>
                </div>
              ))}
            </div>
          </div>
        )
      case 'skills':
        if (skills.length === 0) return null
        return (
          <div key={section} className="mb-5">
            <h2 className="text-sm font-bold text-gray-900 mb-3">Habilidades</h2>
            <div className="flex flex-wrap gap-1.5">
              {skills.map((skill) => (
                <span key={skill} className="px-2 py-0.5 text-xs rounded" style={{ backgroundColor: primaryColor + '15', color: primaryColor }}>{skill}</span>
              ))}
            </div>
          </div>
        )
      case 'languages':
        if (languages.length === 0) return null
        return (
          <div key={section} className="mb-5">
            <h2 className="text-sm font-bold text-gray-900 mb-3">Idiomas</h2>
            {renderLanguages(languages, primaryColor)}
          </div>
        )
      case 'certifications':
        if (certifications.length === 0) return null
        return (
          <div key={section} className="mb-5">
            <h2 className="text-sm font-bold text-gray-900 mb-3">Certificaciones</h2>
            {renderCertifications(certifications, primaryColor)}
          </div>
        )
      case 'projects':
        if (projects.length === 0) return null
        return (
          <div key={section} className="mb-5">
            <h2 className="text-sm font-bold text-gray-900 mb-3">Proyectos</h2>
            {renderProjects(projects, primaryColor)}
          </div>
        )
      default:
        return null
    }
  }

  return (
    <div className="bg-white h-full" style={{ fontFamily: typo.fontFamily, lineHeight: typo.lineHeight }}>
      <div className="relative h-40 overflow-hidden" style={{ backgroundColor: primaryColor }}>
        {personalInfo.photo && (
          <img src={personalInfo.photo} alt="Portada" className="w-full h-full object-cover" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
        <div className="absolute bottom-0 left-0 right-0 p-6 text-white">
          <h1 className="text-2xl font-bold">{personalInfo.fullName || 'Tu Nombre'}</h1>
          <p className="opacity-90" style={{ fontSize: typo.fontSize.subheading }}>{personalInfo.jobTitle || 'Tu Cargo'}</p>
        </div>
      </div>
      <div className="p-6">
        <div className="flex flex-wrap gap-3 mb-5 text-xs text-gray-500">
          {personalInfo.email && <span>{personalInfo.email}</span>}
          {personalInfo.phone && <span>{personalInfo.phone}</span>}
          {personalInfo.location && <span>{personalInfo.location}</span>}
        </div>
        {renderSummary(summary)}
        {sectionOrder.map(renderSection)}
        {renderCustomSections(customSections)}
      </div>
    </div>
  )
}

// Columnas Editoriales — body flows in real CSS columns, newspaper-style
function EditorialColumnsTemplate({ data, settings }: ResumePreviewProps) {
  const { personalInfo, summary, customSections, experiences, education, skills, languages, certifications, projects, sectionOrder } = data
  const primaryColor = settings.primaryColor
  const typo = getTypographyStyles(settings)

  const sectionHeader = (title: string) => (
    <h2 className="text-xs font-bold uppercase tracking-wide mb-2" style={{ color: primaryColor }}>{title}</h2>
  )

  const renderSection = (section: SectionType) => {
    switch (section) {
      case 'experience':
        if (experiences.length === 0) return null
        return (
          <div key={section} className="break-inside-avoid mb-4">
            {sectionHeader('Experiencia')}
            <div className="space-y-3">
              {experiences.map((exp) => (
                <div key={exp.id} className="break-inside-avoid">
                  <p className="font-semibold text-gray-900">{exp.position || 'Cargo'}</p>
                  <p className="text-gray-600">
                    {exp.company || 'Empresa'} · {formatDate(exp.startDate)}–{exp.endDate ? formatDate(exp.endDate) : 'Presente'}
                  </p>
                  {exp.description && <p className="text-gray-500 mt-1 whitespace-pre-line">{exp.description}</p>}
                </div>
              ))}
            </div>
          </div>
        )
      case 'education':
        if (education.length === 0) return null
        return (
          <div key={section} className="break-inside-avoid mb-4">
            {sectionHeader('Educación')}
            <div className="space-y-2">
              {education.map((edu) => (
                <div key={edu.id} className="break-inside-avoid">
                  <p className="font-semibold text-gray-900">{edu.degree || 'Título'}</p>
                  <p className="text-gray-600">{edu.institution || 'Institución'}</p>
                </div>
              ))}
            </div>
          </div>
        )
      case 'skills':
        if (skills.length === 0) return null
        return (
          <div key={section} className="break-inside-avoid mb-4">
            {sectionHeader('Habilidades')}
            <p className="text-gray-600">{skills.join(', ')}</p>
          </div>
        )
      case 'languages':
        if (languages.length === 0) return null
        return (
          <div key={section} className="break-inside-avoid mb-4">
            {sectionHeader('Idiomas')}
            <p className="text-gray-600">{languages.map((l) => `${l.name} (${l.level})`).join(', ')}</p>
          </div>
        )
      case 'certifications':
        if (certifications.length === 0) return null
        return (
          <div key={section} className="break-inside-avoid mb-4">
            {sectionHeader('Certificaciones')}
            {renderCertifications(certifications, primaryColor)}
          </div>
        )
      case 'projects':
        if (projects.length === 0) return null
        return (
          <div key={section} className="break-inside-avoid mb-4">
            {sectionHeader('Proyectos')}
            {renderProjects(projects, primaryColor)}
          </div>
        )
      default:
        return null
    }
  }

  return (
    <div className="p-8 bg-white h-full" style={{ fontFamily: typo.fontFamily, lineHeight: typo.lineHeight, fontSize: typo.fontSize.base }}>
      <div className="text-center mb-6 pb-4 border-b-2" style={{ borderColor: primaryColor }}>
        <h1 className="font-bold text-gray-900" style={{ fontSize: typo.fontSize.heading }}>{personalInfo.fullName || 'Tu Nombre'}</h1>
        <p className="text-gray-600 mt-1" style={{ fontSize: typo.fontSize.subheading }}>{personalInfo.jobTitle || 'Tu Cargo'}</p>
        <p className="text-gray-400 mt-2">
          {[personalInfo.email, personalInfo.phone, personalInfo.location].filter(Boolean).join('  ·  ')}
        </p>
      </div>
      {renderSummary(summary, { center: true })}
      <div className="columns-2 gap-8">{sectionOrder.map(renderSection)}</div>
      {renderCustomSections(customSections, { center: true })}
    </div>
  )
}

// Timeline Oscuro — dark variant of the Timeline template
function DarkTimelineTemplate({ data, settings }: ResumePreviewProps) {
  const { personalInfo, summary, customSections, experiences, education, skills, languages, certifications, projects } = data
  const primaryColor = settings.primaryColor
  const typo = getTypographyStyles(settings)

  return (
    <div className="p-8 bg-gray-950 h-full text-gray-300" style={{ fontFamily: typo.fontFamily, lineHeight: typo.lineHeight }}>
      <div className="mb-6">
        <h1 className="text-xl font-bold text-white">{personalInfo.fullName || 'Tu Nombre'}</h1>
        <p style={{ color: primaryColor }}>{personalInfo.jobTitle || 'Tu Cargo'}</p>
        <div className="flex flex-wrap gap-3 mt-2 text-xs text-gray-500">
          {personalInfo.email && <span>{personalInfo.email}</span>}
          {personalInfo.phone && <span>{personalInfo.phone}</span>}
          {personalInfo.location && <span>{personalInfo.location}</span>}
        </div>
      </div>

      {renderSummary(summary, { dark: true })}
      <div className="relative">
        <div className="absolute left-2 top-0 bottom-0 w-0.5" style={{ backgroundColor: primaryColor + '40' }} />

        {experiences.length > 0 && (
          <div className="mb-6">
            <h2 className="text-sm font-bold text-white mb-3 pl-6">Experiencia</h2>
            <div className="space-y-4">
              {experiences.map((exp) => (
                <div key={exp.id} className="relative pl-6">
                  <div className="absolute left-0 top-1 w-4 h-4 rounded-full border-2 bg-gray-950" style={{ borderColor: primaryColor }} />
                  <div className="text-xs">
                    <div className="flex justify-between items-baseline">
                      <h3 className="font-semibold text-gray-100">{exp.position}</h3>
                      <span className="text-gray-500">{formatDate(exp.startDate)} - {exp.endDate ? formatDate(exp.endDate) : 'Presente'}</span>
                    </div>
                    <p style={{ color: primaryColor }}>{exp.company}</p>
                    {exp.description && <p className="text-gray-400 mt-1 leading-relaxed whitespace-pre-line">{exp.description}</p>}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {education.length > 0 && (
          <div className="mb-6">
            <h2 className="text-sm font-bold text-white mb-3 pl-6">Educación</h2>
            <div className="space-y-4">
              {education.map((edu) => (
                <div key={edu.id} className="relative pl-6">
                  <div className="absolute left-0 top-1 w-4 h-4 rounded-full border-2 bg-gray-950" style={{ borderColor: primaryColor }} />
                  <div className="text-xs">
                    <h3 className="font-semibold text-gray-100">{edu.degree}</h3>
                    <p style={{ color: primaryColor }}>{edu.institution}</p>
                    <p className="text-gray-500">{formatDate(edu.startDate)} - {edu.endDate ? formatDate(edu.endDate) : 'Presente'}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 gap-4 mt-4">
        {skills.length > 0 && (
          <div>
            <h2 className="text-sm font-bold text-white mb-2">Habilidades</h2>
            <div className="flex flex-wrap gap-1">
              {skills.map((skill) => (
                <span key={skill} className="px-2 py-0.5 text-xs rounded bg-white/10 text-gray-200">{skill}</span>
              ))}
            </div>
          </div>
        )}
        {languages.length > 0 && (
          <div>
            <h2 className="text-sm font-bold text-white mb-2">Idiomas</h2>
            <div className="space-y-1 text-xs text-gray-300">
              {languages.map((lang) => (
                <p key={lang.id}>{lang.name} - {lang.level}</p>
              ))}
            </div>
          </div>
        )}
        {certifications.length > 0 && (
          <div>
            <h2 className="text-sm font-bold text-white mb-2">Certificaciones</h2>
            <div className="space-y-2 text-xs">
              {certifications.map((cert) => (
                <div key={cert.id}>
                  <p className="font-medium text-gray-100">{cert.name}</p>
                  <p className="text-gray-500">
                    {cert.issuer}{cert.date && ` • ${formatDate(cert.date)}`}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
        {projects.length > 0 && (
          <div className="col-span-2">
            <h2 className="text-sm font-bold text-white mb-2">Proyectos</h2>
            <div className="space-y-3 text-xs">
              {projects.map((proj) => (
                <div key={proj.id}>
                  <p className="font-medium text-gray-100">{proj.name}</p>
                  {proj.description && (
                    <p className="text-gray-400 mt-0.5 leading-relaxed whitespace-pre-line">{proj.description}</p>
                  )}
                  {proj.technologies.length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-1">
                      {proj.technologies.map((tech) => (
                        <span key={tech} className="px-1.5 py-0.5 rounded bg-white/10 text-gray-300 text-[10px]">{tech}</span>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
      {renderCustomSections(customSections, { dark: true })}
    </div>
  )
}

// Portafolio — gives projects the most visual weight, for devs/diseñadores with a strong portfolio
function PortfolioTemplate({ data, settings }: ResumePreviewProps) {
  const { personalInfo, summary, customSections, experiences, education, skills, languages, certifications, projects } = data
  const primaryColor = settings.primaryColor
  const typo = getTypographyStyles(settings)

  return (
    <div className="p-8 bg-white h-full" style={{ fontFamily: typo.fontFamily, lineHeight: typo.lineHeight }}>
      <div className="mb-6">
        <h1 className="font-bold text-gray-900" style={{ fontSize: typo.fontSize.heading }}>{personalInfo.fullName || 'Tu Nombre'}</h1>
        <p style={{ color: primaryColor, fontSize: typo.fontSize.subheading }}>{personalInfo.jobTitle || 'Tu Cargo'}</p>
        <div className="flex flex-wrap gap-3 mt-2 text-xs text-gray-500">
          {personalInfo.email && <span>{personalInfo.email}</span>}
          {personalInfo.website && <span>{personalInfo.website.replace(/^https?:\/\//, '')}</span>}
          {personalInfo.location && <span>{personalInfo.location}</span>}
        </div>
      </div>

      {renderSummary(summary)}
      {projects.length > 0 && (
        <div className="mb-6">
          <h2 className="text-sm font-bold text-gray-900 mb-3">Proyectos Destacados</h2>
          <div className="grid grid-cols-2 gap-3">
            {projects.map((proj) => (
              <div key={proj.id} className="p-3 rounded-lg border" style={{ borderColor: primaryColor + '40' }}>
                <div className="flex items-center gap-2">
                  <p className="font-semibold text-sm text-gray-900">{proj.name}</p>
                  {proj.url && <Globe className="w-3 h-3 text-gray-400" />}
                </div>
                {proj.description && <p className="text-xs text-gray-500 mt-1 whitespace-pre-line">{proj.description}</p>}
                {proj.technologies.length > 0 && (
                  <div className="flex flex-wrap gap-1 mt-2">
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
        </div>
      )}

      {experiences.length > 0 && (
        <div className="mb-5">
          <h2 className="text-sm font-bold text-gray-900 mb-3 pb-1 border-b">Experiencia</h2>
          <div className="space-y-3 text-xs">
            {experiences.map((exp) => (
              <div key={exp.id}>
                <div className="flex justify-between items-baseline">
                  <h3 className="font-semibold text-gray-900">{exp.position}</h3>
                  <span className="text-gray-400">{formatDate(exp.startDate)} - {exp.endDate ? formatDate(exp.endDate) : 'Presente'}</span>
                </div>
                <p style={{ color: primaryColor }}>{exp.company}</p>
                {exp.description && <p className="text-gray-500 mt-1 leading-relaxed whitespace-pre-line">{exp.description}</p>}
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 gap-4">
        {education.length > 0 && (
          <div>
            <h2 className="text-sm font-bold text-gray-900 mb-2">Educación</h2>
            <div className="space-y-1 text-xs text-gray-600">
              {education.map((edu) => (
                <p key={edu.id}>{edu.degree} — {edu.institution}</p>
              ))}
            </div>
          </div>
        )}
        {skills.length > 0 && (
          <div>
            <h2 className="text-sm font-bold text-gray-900 mb-2">Habilidades</h2>
            <div className="flex flex-wrap gap-1">
              {skills.map((skill) => (
                <span key={skill} className="px-2 py-0.5 text-xs rounded" style={{ backgroundColor: primaryColor + '15', color: primaryColor }}>{skill}</span>
              ))}
            </div>
          </div>
        )}
        {languages.length > 0 && (
          <div>
            <h2 className="text-sm font-bold text-gray-900 mb-2">Idiomas</h2>
            {renderLanguages(languages, primaryColor, 'list')}
          </div>
        )}
        {certifications.length > 0 && (
          <div>
            <h2 className="text-sm font-bold text-gray-900 mb-2">Certificaciones</h2>
            {renderCertifications(certifications, primaryColor)}
          </div>
        )}
      </div>
      {renderCustomSections(customSections)}
    </div>
  )
}

const templateComponents = {
  linkedin: LinkedInTemplate,
  minimal: MinimalTemplate,
  professional: ProfessionalTemplate,
  compact: CompactTemplate,
  modern: ModernTemplate,
  elegant: ElegantTemplate,
  timeline: TimelineTemplate,
  creative: CreativeTemplate,
  classic: ClassicTemplate,
  executive: ExecutiveTemplate,
  editorial: EditorialTemplate,
  developer: DeveloperTemplate,
  infographic: InfographicTemplate,
  duotone: DuotoneTemplate,
  'ats-basic': ATSBasicTemplate,
  'ats-plus': ATSPlusTemplate,
  monochrome: MonochromeTemplate,
  'ats-compact': ATSCompactTemplate,
  swiss: SwissTemplate,
  'dark-sidebar': DarkSidebarTemplate,
  'photo-banner': PhotoBannerTemplate,
  'editorial-columns': EditorialColumnsTemplate,
  'dark-timeline': DarkTimelineTemplate,
  portfolio: PortfolioTemplate,
}

export function ResumePreview({ data, settings, fitNonce, onFit }: ResumePreviewProps) {
  const TemplateComponent = templateComponents[settings.template] || LinkedInTemplate
  const shadow = `0 20px 45px -20px ${settings.primaryColor}45, 0 8px 20px -10px ${settings.primaryColor}30`

  const measureRef = useRef<HTMLDivElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const [contentHeight, setContentHeight] = useState(PAGE_HEIGHT_PX)
  const [containerWidth, setContainerWidth] = useState(PAGE_WIDTH_PX)

  // Measure the full, unclipped content height to know how many A4 pages it needs
  useLayoutEffect(() => {
    const el = measureRef.current
    if (!el) return
    const update = () => setContentHeight(el.scrollHeight)
    update()
    const observer = new ResizeObserver(update)
    observer.observe(el)
    return () => observer.disconnect()
  }, [data, settings])

  // Track available width so pages scale down to fit the panel
  useLayoutEffect(() => {
    const el = containerRef.current
    if (!el) return
    const update = () => setContainerWidth(el.clientWidth)
    update()
    const observer = new ResizeObserver(update)
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  // Auto-fit to one A4 page: while a fit request is active, step font scale / line
  // height down one notch per render until the content fits or hits the floor.
  const fittingNonce = useRef(0)
  useEffect(() => {
    if (fitNonce && fitNonce !== fittingNonce.current) fittingNonce.current = fitNonce
  }, [fitNonce])
  useEffect(() => {
    if (!fittingNonce.current || !onFit) return
    const el = measureRef.current
    if (!el) return

    if (el.scrollHeight <= PAGE_HEIGHT_PX * 0.98) {
      fittingNonce.current = 0
      toast.success('El CV entra en una página.')
      return
    }

    // Alternate: trim spacing first (less noticeable), then font size.
    if (settings.lineHeight > 1.25) {
      onFit({ lineHeight: Math.round((settings.lineHeight - 0.05) * 20) / 20 })
    } else if (settings.fontScale > 70) {
      onFit({ fontScale: settings.fontScale - 5 })
    } else {
      fittingNonce.current = 0
      toast.warning('No se puede comprimir más. Acortá algún texto para que entre en una página.')
    }
  })

  const pageCount = Math.max(1, Math.ceil(contentHeight / PAGE_HEIGHT_PX))
  const scale = containerWidth > 0 ? containerWidth / PAGE_WIDTH_PX : 1
  const scaledWidth = PAGE_WIDTH_PX * scale
  const scaledHeight = PAGE_HEIGHT_PX * scale
  const pages = Array.from({ length: pageCount }, (_, i) => i)

  return (
    <div ref={containerRef} className="w-full">
      {/* Hidden, unclipped copy used only to measure total content height */}
      <div
        ref={measureRef}
        aria-hidden
        style={{ position: 'absolute', visibility: 'hidden', pointerEvents: 'none', left: -9999, top: 0, width: PAGE_WIDTH_PX }}
      >
        <TemplateComponent data={data} settings={settings} />
      </div>

      {/* Off-screen native-size A4 pages — the only thing the PDF export captures.
          position:fixed keeps them out of layout (no phantom scrollbar) while still
          rendered; no visibility:hidden / opacity:0, which the screenshot library
          copies onto every cloned node and would export a blank page. */}
      <div aria-hidden style={{ position: 'fixed', pointerEvents: 'none', left: -99999, top: 0 }}>
        {pages.map((i) => (
          <div
            key={i}
            className="resume-page-export bg-white"
            style={{ width: PAGE_WIDTH_PX, height: PAGE_HEIGHT_PX, overflow: 'hidden' }}
          >
            <div style={{ width: PAGE_WIDTH_PX, marginTop: -i * PAGE_HEIGHT_PX }}>
              <TemplateComponent data={data} settings={settings} />
            </div>
          </div>
        ))}
      </div>

      {/* Visible pages, scaled to fit the panel */}
      <div key={settings.template} className="resume-fade-in resume-pages flex flex-col items-center gap-6">
        {pages.map((i) => (
          <div key={i} className="resume-page-wrapper flex flex-col items-center">
            <div
              className="resume-page relative overflow-hidden rounded-sm border bg-white transition-shadow duration-300"
              style={{ width: scaledWidth, height: scaledHeight, boxShadow: shadow }}
            >
              <div
                style={{
                  width: PAGE_WIDTH_PX,
                  height: PAGE_HEIGHT_PX,
                  transform: `scale(${scale})`,
                  transformOrigin: 'top left',
                  overflow: 'hidden',
                }}
              >
                <div style={{ width: PAGE_WIDTH_PX, marginTop: -i * PAGE_HEIGHT_PX }}>
                  <TemplateComponent data={data} settings={settings} />
                </div>
              </div>
            </div>
            <span className="no-print text-xs text-muted-foreground mt-2">
              Pagina {i + 1} de {pageCount}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}
