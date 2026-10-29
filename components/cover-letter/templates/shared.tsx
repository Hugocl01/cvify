import type { CoverLetterData, CoverLetterSettings } from '@/types/cover-letter'
import { formatDate } from '@/components/resume/templates/shared'

export interface CoverLetterPreviewProps {
  data: CoverLetterData
  settings: CoverLetterSettings
  /** Bumped by the parent to request an auto-fit-to-one-page pass */
  fitNonce?: number
  onFit?: (settings: Partial<CoverLetterSettings>) => void
}

// Re-exported so every cover-letter template imports everything it needs from
// this one module, without needing to know these helpers live under the CV
// templates directory — they're kind-agnostic (fonts, page size, typography,
// date formatting, contact-link rendering, empty-field fallbacks).
export {
  PAGE_WIDTH_PX,
  PAGE_HEIGHT_PX,
  FONT_FAMILY_STACKS,
  getTypographyStyles,
  formatDate,
  renderContactLinks,
  fieldFallback,
} from '@/components/resume/templates/shared'

/** The letter body: date, optional subject line, greeting, paragraphs, closing + signature. */
export function renderLetterBody(data: CoverLetterData, contentLanguage: CoverLetterSettings['contentLanguage'], opts: { dark?: boolean } = {}) {
  const body = opts.dark ? 'text-gray-300' : 'text-gray-700'
  const muted = opts.dark ? 'text-gray-400' : 'text-gray-500'
  const strong = opts.dark ? 'text-gray-100' : 'text-gray-900'

  return (
    <div className={`text-sm leading-relaxed ${body}`}>
      {data.date && <p className={`mb-6 text-xs ${muted}`}>{formatDate(data.date, contentLanguage)}</p>}
      {(data.recipient.hiringManagerName || data.recipient.companyName || data.recipient.address) && (
        <div className={`mb-6 text-xs ${muted}`}>
          {data.recipient.hiringManagerName && <p>{data.recipient.hiringManagerName}</p>}
          {data.recipient.companyName && <p>{data.recipient.companyName}</p>}
          {data.recipient.address && <p>{data.recipient.address}</p>}
        </div>
      )}
      {data.subject && <p className={`mb-4 font-medium ${strong}`}>{data.subject}</p>}
      {data.greeting && <p className="mb-4">{data.greeting}</p>}
      {data.bodyParagraphs.filter((p) => p.text.trim()).map((paragraph) => (
        <p key={paragraph.id} className="mb-4 whitespace-pre-line">{paragraph.text}</p>
      ))}
      {data.closing && <p className="mt-6">{data.closing}</p>}
      {(data.signatureName || data.personalInfo.fullName) && (
        <p className={`mt-1 font-medium ${strong}`}>{data.signatureName || data.personalInfo.fullName}</p>
      )}
    </div>
  )
}
