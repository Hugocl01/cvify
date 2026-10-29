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
      {
        src: '/apple-icon.png',
        sizes: '180x180',
        type: 'image/png',
      },
      {
        src: '/icon.svg',
        sizes: 'any',
        type: 'image/svg+xml',
      },
    ],
  }
}
