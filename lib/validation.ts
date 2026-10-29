/**
 * Lightweight, non-blocking field validation for the resume forms.
 *
 * These are advisory checks shown inline next to the field (via FieldError),
 * not a submit-time gate — the editor has no "submit", data is always saved
 * as-is. Every check treats an empty value as valid: a field left blank is a
 * normal work-in-progress state, not an error.
 *
 * Returns an error *code*, not a message: these are plain functions with no
 * i18n dependency, so the caller (a component with `useTranslations`) maps the
 * code to `t(\`forms.validation.${code}\`)`.
 */

export type ValidationErrorCode = 'invalidEmail' | 'invalidUrl' | 'endBeforeStart'

/**
 * Recommended max length for the professional summary. Shared by the live
 * character-count hint (summary-form.tsx) and the "Revisar" analysis
 * (resume-analysis.ts) so the two surfaces never disagree about whether the
 * same summary is too long.
 */
export const SUMMARY_RECOMMENDED_MAX = 400

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function emailError(value: string): ValidationErrorCode | null {
  const v = value.trim()
  if (!v) return null
  return EMAIL_RE.test(v) ? null : 'invalidEmail'
}

// Accepts "https://example.com", "example.com", "sub.example.com/path", etc.
// Deliberately loose: the field also doubles as a free-text handle in some templates.
const DOMAIN_RE = /^(https?:\/\/)?[a-z0-9-]+(\.[a-z0-9-]+)+(\/\S*)?$/i

export function urlError(value: string): ValidationErrorCode | null {
  const v = value.trim()
  if (!v) return null
  return DOMAIN_RE.test(v) ? null : 'invalidUrl'
}

/** Month-input strings ("YYYY-MM") compare correctly as plain strings. */
export function dateRangeError(startDate: string, endDate: string): ValidationErrorCode | null {
  if (!startDate || !endDate) return null
  return endDate < startDate ? 'endBeforeStart' : null
}
