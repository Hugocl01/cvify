'use client'

import { useEffect } from 'react'

/**
 * Last-resort boundary for errors thrown by the root layout itself (rare —
 * app/error.tsx covers everything below it). Must render its own <html>/<body>
 * since it replaces the whole document when triggered.
 */
export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error('Unhandled root error:', error)
  }, [error])

  return (
    <html lang="es">
      <head>
        <title>Algo salió mal - CVify</title>
      </head>
      <body style={{ background: '#f5f5f7', color: '#1d1d1f', fontFamily: 'system-ui, sans-serif' }}>
        <main id="main" style={{ minHeight: '100dvh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
          <div style={{ maxWidth: 360, textAlign: 'center' }}>
            <h1 style={{ fontSize: 18, fontWeight: 600, margin: 0 }}>Algo salió mal</h1>
            <p style={{ fontSize: 14, color: '#58585d', marginTop: 8, marginBottom: 24, lineHeight: 1.5 }}>
              Se produjo un error inesperado al cargar la aplicación.
            </p>
            <button
              onClick={reset}
              style={{
                background: '#1d1d1f',
                color: '#fff',
                border: 'none',
                borderRadius: 8,
                padding: '8px 16px',
                fontSize: 14,
                fontWeight: 500,
                cursor: 'pointer',
              }}
            >
              Reintentar
            </button>
          </div>
        </main>
      </body>
    </html>
  )
}
