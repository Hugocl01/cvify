import { compressToEncodedURIComponent } from 'lz-string'
import { decompressUriBounded } from '@/lib/bounded-lz'
import { normalizeDocument } from '@/lib/document-normalize'
import type { CvifyDocument, DocumentKind } from '@/types/document'
import type { ResumeData, ResumeSettings } from '@/types/resume'
import type { CoverLetterData, CoverLetterSettings } from '@/types/cover-letter'

/** Largest fragment we'll try to decompress, and the largest result we'll parse. A real CV is a few KB; a photo adds a few hundred KB. */
export const MAX_FRAGMENT_CHARS = 2_000_000
export const MAX_DECOMPRESSED_CHARS = 12_000_000

/** Strips the photo — by far the biggest contributor to a share link's length — unless the caller opts in. */
function withoutPhoto<T extends { personalInfo: { photo: string | null } }>(data: T): T {
  return { ...data, personalInfo: { ...data.personalInfo, photo: null } }
}

/**
 * Drops empty values (`''`, `null`, `[]`) from objects so the link doesn't spend bytes on fields
 * that `normalizeDocument` puts back as defaults on the other side. Array *items* are left whole:
 * normalization doesn't fill in a missing field inside, say, one experience, so every key stays.
 */
export function compactForShare<T>(value: T, insideArray = false): T {
  if (Array.isArray(value)) return value.map((item) => compactForShare(item, true)) as T
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {}
    for (const [key, raw] of Object.entries(value)) {
      const next = compactForShare(raw, insideArray)
      const empty = next === '' || next === null || (Array.isArray(next) && next.length === 0)
      if (!insideArray && empty) continue
      out[key] = next
    }
    return out as T
  }
  return value
}

/**
 * Compresses a document into a URL-fragment-safe string — meant to go after
 * a `#`, which browsers never send to a server, keeping this a genuinely
 * backend-less "share": nothing is ever uploaded, the recipient's browser
 * decompresses and renders it locally, the same as loading from localStorage.
 */
export function buildShareFragment(
  kind: DocumentKind,
  data: ResumeData | CoverLetterData,
  settings: ResumeSettings | CoverLetterSettings,
  includePhoto: boolean,
): string {
  const payload = {
    app: 'cvify' as const,
    kind,
    id: 'shared',
    name: '',
    data: compactForShare(includePhoto ? data : withoutPhoto(data)),
    settings: compactForShare(settings),
  }
  return compressToEncodedURIComponent(JSON.stringify(payload))
}

/** Inverse of buildShareFragment — returns null for anything that isn't a valid, readable CVify share payload. */
export function parseShareFragment(fragment: string, maxDecompressedChars = MAX_DECOMPRESSED_CHARS): CvifyDocument | null {
  if (!fragment || fragment.length > MAX_FRAGMENT_CHARS) return null

  // A tiny, hostile fragment can describe an enormous document ("decompression bomb"): the bounded
  // decoder gives up as soon as the output would be implausibly large, instead of freezing the tab.
  let json: string | null
  try {
    json = decompressUriBounded(fragment, maxDecompressedChars)
  } catch {
    return null
  }
  if (!json) return null

  let raw: unknown
  try {
    raw = JSON.parse(json)
  } catch {
    return null
  }
  if (!raw || typeof raw !== 'object' || (raw as { app?: unknown }).app !== 'cvify') return null

  // Same normalization every document goes through on load from localStorage
  // or a `.cvify.json` import — a share link is just another untrusted source,
  // and normalizeDocument already fills in/discards anything malformed there.
  return normalizeDocument(raw)
}
