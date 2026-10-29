import type { MetadataRoute } from 'next'
import { TEMPLATE_COUNT } from '@/lib/template-registry'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'CVify - Crea tu currículum profesional',
    short_name: 'CVify',
    description:
      'Crea currículums profesionales con vista previa en tiempo real, ' + TEMPLATE_COUNT + ' plantillas, paginación real y exportación a PDF.',
    start_url: '/',
    display: 'standalone',
    background_color: '#f5f5f7',
    theme_color: '#f5f5f7',
    icons: [
      { src: '/icon.svg', sizes: 'any', type: 'image/svg+xml' },
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: '/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  }
}
