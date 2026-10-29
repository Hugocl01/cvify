import type { MetadataRoute } from 'next'

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      // App screens and private/encrypted views, not content — see app/sitemap.ts.
      disallow: ['/editor', '/editor/*', '/dashboard', '/share', '/applications', '/s/', '/offline.html'],
    },
  }
}
