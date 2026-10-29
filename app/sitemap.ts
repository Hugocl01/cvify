import type { MetadataRoute } from 'next'

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://cvify.vercel.app'

// Only marketing/legal content lives here — /editor and /dashboard are app screens, not indexable
// content (see robots.ts).
const PATHS = ['/', '/templates', '/legal/privacy', '/legal/cookies', '/legal/terms']

export default function sitemap(): MetadataRoute.Sitemap {
  return PATHS.map((path) => ({ url: `${SITE_URL}${path}`, lastModified: new Date() }))
}
