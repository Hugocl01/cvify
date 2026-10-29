import createMiddleware from 'next-intl/middleware'
import { routing } from '@/i18n/routing'

// Next.js 16 renamed the "middleware" file convention to "proxy" (same
// behavior, just a rename) — this file's location/name is what Next.js
// discovers, next-intl's `createMiddleware` just returns a standard
// proxy-compatible request handler.
export default createMiddleware(routing)

export const config = {
  // Skip API routes, Next internals and any request for a file (has a dot,
  // e.g. /icon.svg, /robots.txt, /sitemap.xml, /manifest.webmanifest). The generated social images
  // (/es/opengraph-image…) are skipped too: their URLs are written into the page metadata with the
  // locale prefix, and a crawler shouldn't have to follow a redirect to fetch them.
  matcher: ['/((?!api|_next|_vercel|.*opengraph-image|.*twitter-image|.*\\..*).*)'],
}
