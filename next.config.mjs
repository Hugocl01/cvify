import createNextIntlPlugin from 'next-intl/plugin'

const withNextIntl = createNextIntlPlugin('./i18n/request.ts')

const isProd = process.env.NODE_ENV === 'production'

/**
 * Content Security Policy: the browser refuses anything the app doesn't itself need — no third-party scripts,
 * images, frames or connections, no plugins. `'unsafe-inline'` for scripts and styles is a deliberate trade:
 * Next streams inline bootstrap scripts and the theme switcher is inline, and nonces would force every page
 * to render dynamically. The policy still blocks external script loading, eval, framing and data exfiltration
 * to other origins. Production only: `next dev` needs eval and a websocket for hot reload.
 */
const csp = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:", // inline photos, and the SVG→PNG step of the PDF export
  "font-src 'self' data:",
  "connect-src 'self'", // the encrypted short-link API and analytics beacons are same-origin
  "worker-src 'self' blob:",
  "manifest-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'self'",
  'upgrade-insecure-requests',
].join('; ')

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Don't advertise the framework in every response.
  poweredByHeader: false,
  images: {
    unoptimized: true,
  },
  // The English site was removed: send old /en links (bookmarks, search results) to the Spanish page.
  async redirects() {
    return [
      { source: '/en', destination: '/', permanent: true },
      { source: '/en/:path*', destination: '/:path*', permanent: true },
    ]
  },
  async headers() {
    return [
      {
        // Applies to every route: this app has no auth/session, but these are
        // cheap, standard defenses (clickjacking, MIME sniffing, referrer leakage).
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()' },
          { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
          ...(isProd
            ? [
                { key: 'Content-Security-Policy', value: csp },
                // HTTPS only, for a year. (No `preload`: that is a one-way door to decide separately.)
                { key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains' },
              ]
            : []),
        ],
      },
      {
        // A short link's page: never reveal where the visitor came from or which link they opened.
        source: '/s/:path*',
        headers: [{ key: 'Referrer-Policy', value: 'no-referrer' }],
      },
      {
        // The browser must always re-check this file for updates — a cached,
        // stale sw.js would mean a bug fix or new caching strategy never reaches
        // returning visitors.
        source: '/sw.js',
        headers: [{ key: 'Cache-Control', value: 'no-cache' }],
      },
    ]
  },
}

export default withNextIntl(nextConfig)
