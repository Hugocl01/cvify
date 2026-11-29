import { track } from '@vercel/analytics'

/**
 * Anonymous product events: which feature gets used, never what the user wrote. Vercel Web
 * Analytics is cookie-less and doesn't identify people; on top of that nothing here carries
 * CV content, names, emails or document ids, and "Do Not Track" turns it all off.
 *
 * The event catalogue is closed (a typed map) so a new event can't accidentally attach free text.
 */
interface EventMap {
  template_selected: { template: string; kind: 'resume' | 'cover-letter' }
  document_exported: { format: 'pdf' | 'word' | 'json' | 'backup' }
  document_imported: { source: 'pdf' | 'docx' | 'json-resume' | 'cvify-json' | 'backup' }
  share_link_created: { kind: 'resume' | 'cover-letter' }
  application_added: { status: string }
  job_match_used: Record<string, never>
  ats_review_opened: Record<string, never>
  letter_draft_created: Record<string, never>
  auto_backup_enabled: Record<string, never>
  versions_compared: { base: 'snapshot' | 'document' }
  follow_ups_exported: { count: number }
}

export function trackEvent<N extends keyof EventMap>(name: N, ...props: EventMap[N] extends Record<string, never> ? [] : [EventMap[N]]): void {
  try {
    if (typeof navigator !== 'undefined' && (navigator.doNotTrack === '1' || (window as { doNotTrack?: string }).doNotTrack === '1')) return
    track(name, props[0] as Record<string, string> | undefined)
  } catch {
    // Analytics must never break the app.
  }
}
