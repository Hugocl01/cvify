import type { ComponentType } from 'react'
import dynamic from 'next/dynamic'
import type { TemplateType } from '@/types/resume'
import type { CoverLetterPreviewProps } from './shared'

// Code-split per template — see components/resume/templates/index.ts for why.
export const coverLetterTemplateComponents = {
  linkedin: dynamic(() => import('./linkedin').then((m) => m.LinkedInCoverLetterTemplate)),
  minimal: dynamic(() => import('./minimal').then((m) => m.MinimalCoverLetterTemplate)),
  professional: dynamic(() => import('./professional').then((m) => m.ProfessionalCoverLetterTemplate)),
  compact: dynamic(() => import('./compact').then((m) => m.CompactCoverLetterTemplate)),
  modern: dynamic(() => import('./modern').then((m) => m.ModernCoverLetterTemplate)),
  elegant: dynamic(() => import('./elegant').then((m) => m.ElegantCoverLetterTemplate)),
  timeline: dynamic(() => import('./timeline').then((m) => m.TimelineCoverLetterTemplate)),
  creative: dynamic(() => import('./creative').then((m) => m.CreativeCoverLetterTemplate)),
  classic: dynamic(() => import('./classic').then((m) => m.ClassicCoverLetterTemplate)),
  executive: dynamic(() => import('./executive').then((m) => m.ExecutiveCoverLetterTemplate)),
  editorial: dynamic(() => import('./editorial').then((m) => m.EditorialCoverLetterTemplate)),
  developer: dynamic(() => import('./developer').then((m) => m.DeveloperCoverLetterTemplate)),
  infographic: dynamic(() => import('./infographic').then((m) => m.InfographicCoverLetterTemplate)),
  duotone: dynamic(() => import('./duotone').then((m) => m.DuotoneCoverLetterTemplate)),
  'ats-basic': dynamic(() => import('./ats-basic').then((m) => m.ATSBasicCoverLetterTemplate)),
  'ats-plus': dynamic(() => import('./ats-plus').then((m) => m.ATSPlusCoverLetterTemplate)),
  monochrome: dynamic(() => import('./monochrome').then((m) => m.MonochromeCoverLetterTemplate)),
  'ats-compact': dynamic(() => import('./ats-compact').then((m) => m.ATSCompactCoverLetterTemplate)),
  swiss: dynamic(() => import('./swiss').then((m) => m.SwissCoverLetterTemplate)),
  'dark-sidebar': dynamic(() => import('./dark-sidebar').then((m) => m.DarkSidebarCoverLetterTemplate)),
  'photo-banner': dynamic(() => import('./photo-banner').then((m) => m.PhotoBannerCoverLetterTemplate)),
  'editorial-columns': dynamic(() => import('./editorial-columns').then((m) => m.EditorialColumnsCoverLetterTemplate)),
  'dark-timeline': dynamic(() => import('./dark-timeline').then((m) => m.DarkTimelineCoverLetterTemplate)),
  portfolio: dynamic(() => import('./portfolio').then((m) => m.PortfolioCoverLetterTemplate)),
  nordic: dynamic(() => import('./nordic').then((m) => m.NordicCoverLetterTemplate)),
  impact: dynamic(() => import('./impact').then((m) => m.ImpactCoverLetterTemplate)),
  'soft-sidebar': dynamic(() => import('./soft-sidebar').then((m) => m.SoftSidebarCoverLetterTemplate)),
  cards: dynamic(() => import('./cards').then((m) => m.CardsCoverLetterTemplate)),
} satisfies Record<TemplateType, ComponentType<CoverLetterPreviewProps>>
