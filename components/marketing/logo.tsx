import { useId } from 'react'
import { cn } from '@/lib/utils'

/**
 * CVify mark: a blue tile with a large page (A4 proportions, folded corner, a heading and three text lines).
 * Same drawing as public/icon.svg and the generated PNG icons, so the app looks the same in the header and
 * in the browser tab. Fixed colours on purpose: it reads the same in light and dark mode.
 */
export function LogoMark({ className }: { className?: string }) {
  const gradient = useId()
  return (
    <svg viewBox="0 0 24 24" aria-hidden fill="none" className={cn('size-6', className)}>
      <defs>
        <linearGradient id={gradient} x1="12" y1="0" x2="12" y2="24" gradientUnits="userSpaceOnUse">
          <stop stopColor="#3B7BF0" />
          <stop offset="1" stopColor="#1E55C4" />
        </linearGradient>
      </defs>
      <rect width="24" height="24" rx="6.5" fill={`url(#${gradient})`} />
      <path d="M6.8 5.55a.9.9 0 0 1 .9-.9h5.9l3.6 3.6v9.9a.9.9 0 0 1-.9.9H7.7a.9.9 0 0 1-.9-.9V5.55Z" fill="#F6F9FF" />
      <path d="M13.6 4.65v2.7c0 .5.4.9.9.9h2.7l-3.6-3.6Z" fill="#B9CEF6" />
      <rect x="8.9" y="10" width="3.8" height="1.3" rx=".65" fill="#2B63D6" />
      <rect x="8.9" y="12.7" width="6.2" height=".95" rx=".475" fill="#2B63D6" fillOpacity=".5" />
      <rect x="8.9" y="14.65" width="6.2" height=".95" rx=".475" fill="#2B63D6" fillOpacity=".5" />
      <rect x="8.9" y="16.6" width="4" height=".95" rx=".475" fill="#2B63D6" fillOpacity=".32" />
    </svg>
  )
}
