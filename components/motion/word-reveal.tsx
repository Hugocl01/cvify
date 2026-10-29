import type { CSSProperties } from 'react'

/**
 * Headline that rises in word by word. Each word sits in an overflow-hidden line box so
 * it appears to slide out from behind a mask. Pure CSS (see `.word-up`), so it plays from
 * the first paint instead of waiting for JS — this is usually the page's LCP element.
 * The full text stays in an sr-only span so assistive tech reads one clean sentence.
 */
export function WordReveal({
  text,
  className,
  delay = 0,
  highlightLast = 0,
}: {
  text: string
  className?: string
  /** Seconds before the first word starts. */
  delay?: number
  /** Number of trailing words rendered with the animated gradient. */
  highlightLast?: number
}) {
  const words = text.split(' ')
  return (
    <span className={className}>
      <span className="sr-only">{text}</span>
      <span aria-hidden>
        {words.map((word, i) => (
          <span key={i} className="inline-block overflow-hidden align-bottom pb-[0.12em] -mb-[0.12em]">
            <span
              className={`word-up ${i >= words.length - highlightLast ? 'text-gradient' : ''}`}
              style={{ '--d': `${Math.round((delay + i * 0.06) * 1000)}ms` } as CSSProperties}
            >
              {word}
            </span>
            {i < words.length - 1 ? ' ' : ''}
          </span>
        ))}
      </span>
    </span>
  )
}
