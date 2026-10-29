import { cn } from '@/lib/utils'

/** CVify mark: a page with a folded corner and two text lines, drawn inline so it inherits colour. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={cn('size-6', className)}>
      <rect width="24" height="24" rx="7" className="fill-foreground" />
      <path d="M8 6.5h5.2L16 9.3V17a.9.9 0 0 1-.9.9H8.9A.9.9 0 0 1 8 17V6.5Z" className="fill-background" />
      <path d="M13.2 6.5v2.1c0 .4.3.7.7.7H16" className="fill-none stroke-foreground/30" strokeWidth="0.8" />
      <rect x="9.4" y="11.4" width="5.2" height="1" rx=".5" className="fill-foreground/70" />
      <rect x="9.4" y="13.6" width="3.4" height="1" rx=".5" className="fill-foreground/40" />
    </svg>
  )
}
