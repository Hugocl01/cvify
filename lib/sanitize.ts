/**
 * Everything a CV contains can come from someone else: a share link, a `.cvify.json`, a JSON Resume, a
 * backup. These helpers turn untrusted values into safe ones before they reach the page, so opening
 * a stranger's CV can't run script, load remote content or break the layout.
 */

/**
 * A link target we're willing to render as `<a href>`: http(s) and mailto only. A bare domain
 * ("example.com/cv") gets https://. Anything else — `javascript:`, `data:`, `vbscript:` — yields undefined.
 */
export function safeHref(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined
  const text = value.trim()
  if (!text || text.length > 2048) return undefined
  if (/^(https?:\/\/|mailto:)/i.test(text)) {
    try {
      const url = new URL(text)
      return url.protocol === 'http:' || url.protocol === 'https:' || url.protocol === 'mailto:' ? url.href : undefined
    } catch {
      return undefined
    }
  }
  // No scheme at all: accept only something that really looks like a host name.
  if (/^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+(:\d+)?([/?#]\S*)?$/i.test(text)) return safeHref(`https://${text}`)
  return undefined
}

const PHOTO_PREFIX = /^data:image\/(png|jpe?g|webp|gif);base64,/i
const BASE64_BODY = /^[A-Za-z0-9+/]*={0,2}$/

/**
 * A profile photo is only ever an inline image the user picked in this app. A remote URL in that field
 * (which a crafted share link could carry) would make the viewer's browser call out to a third party,
 * revealing their IP and that they opened the document — so anything else becomes "no photo".
 */
export function sanitizePhoto(value: unknown): string | null {
  if (typeof value !== 'string') return null
  const prefix = PHOTO_PREFIX.exec(value)
  if (!prefix) return null
  return BASE64_BODY.test(value.slice(prefix[0].length)) ? value : null
}

const HEX_COLOR = /^#[0-9a-f]{6}$/i

/** Accent colours are used inside CSS values; only a plain #rrggbb is allowed through. */
export function sanitizeColor(value: unknown, fallback: string): string {
  return typeof value === 'string' && HEX_COLOR.test(value.trim()) ? value.trim() : fallback
}

export const clampNumber = (value: unknown, min: number, max: number, fallback: number): number =>
  typeof value === 'number' && Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : fallback
