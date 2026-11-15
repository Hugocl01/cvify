import type { ComponentType } from 'react'
import dynamic from 'next/dynamic'
import type { TemplateType } from '@/types/resume'
import type { ResumePreviewProps } from './shared'

// Code-split per template: the editor only ever renders the one template the
// active document uses, but a static import of all 24 would still put every
// template's JS in the initial bundle. `next/dynamic` here is never wrapped in
// `ssr: false` because it doesn't need to be — these components only ever
// render client-side, gated behind `store.isLoaded` in `editor-screen.tsx`.
export const templateComponents = {
  linkedin: dynamic(() => import('./linkedin').then((m) => m.LinkedInTemplate)),
  minimal: dynamic(() => import('./minimal').then((m) => m.MinimalTemplate)),
  professional: dynamic(() => import('./professional').then((m) => m.ProfessionalTemplate)),
  compact: dynamic(() => import('./compact').then((m) => m.CompactTemplate)),
  modern: dynamic(() => import('./modern').then((m) => m.ModernTemplate)),
  elegant: dynamic(() => import('./elegant').then((m) => m.ElegantTemplate)),
  timeline: dynamic(() => import('./timeline').then((m) => m.TimelineTemplate)),
  creative: dynamic(() => import('./creative').then((m) => m.CreativeTemplate)),
  classic: dynamic(() => import('./classic').then((m) => m.ClassicTemplate)),
  executive: dynamic(() => import('./executive').then((m) => m.ExecutiveTemplate)),
  editorial: dynamic(() => import('./editorial').then((m) => m.EditorialTemplate)),
  developer: dynamic(() => import('./developer').then((m) => m.DeveloperTemplate)),
  infographic: dynamic(() => import('./infographic').then((m) => m.InfographicTemplate)),
  duotone: dynamic(() => import('./duotone').then((m) => m.DuotoneTemplate)),
  'ats-basic': dynamic(() => import('./ats-basic').then((m) => m.ATSBasicTemplate)),
  'ats-plus': dynamic(() => import('./ats-plus').then((m) => m.ATSPlusTemplate)),
  monochrome: dynamic(() => import('./monochrome').then((m) => m.MonochromeTemplate)),
  'ats-compact': dynamic(() => import('./ats-compact').then((m) => m.ATSCompactTemplate)),
  swiss: dynamic(() => import('./swiss').then((m) => m.SwissTemplate)),
  'dark-sidebar': dynamic(() => import('./dark-sidebar').then((m) => m.DarkSidebarTemplate)),
  'photo-banner': dynamic(() => import('./photo-banner').then((m) => m.PhotoBannerTemplate)),
  'editorial-columns': dynamic(() => import('./editorial-columns').then((m) => m.EditorialColumnsTemplate)),
  'dark-timeline': dynamic(() => import('./dark-timeline').then((m) => m.DarkTimelineTemplate)),
  portfolio: dynamic(() => import('./portfolio').then((m) => m.PortfolioTemplate)),
  nordic: dynamic(() => import('./nordic').then((m) => m.NordicTemplate)),
  impact: dynamic(() => import('./impact').then((m) => m.ImpactTemplate)),
  'soft-sidebar': dynamic(() => import('./soft-sidebar').then((m) => m.SoftSidebarTemplate)),
  cards: dynamic(() => import('./cards').then((m) => m.CardsTemplate)),
} satisfies Record<TemplateType, ComponentType<ResumePreviewProps>>
