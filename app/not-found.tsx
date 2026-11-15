/**
 * Root-level fallback (Next.js requirement when the real layout lives under
 * app/[locale]/): only reached for a request that doesn't even match the
 * locale segment. Renders its own <html>/<body> since there is no layout
 * above it — same reasoning as global-error.tsx.
 */
export default function RootNotFound() {
  return (
    <html lang="es">
      <head>
        <title>Página no encontrada - CVify</title>
      </head>
      <body style={{ background: '#f5f5f7', color: '#1d1d1f', fontFamily: 'system-ui, sans-serif' }}>
        <main id="main" style={{ minHeight: '100dvh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
          <div style={{ maxWidth: 360, textAlign: 'center' }}>
            <h1 style={{ fontSize: 18, fontWeight: 600, margin: 0 }}>Página no encontrada</h1>
            <p style={{ fontSize: 14, color: '#58585d', marginTop: 8, marginBottom: 24, lineHeight: 1.5 }}>
              La página que buscas no existe o se ha movido.
            </p>
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- bare fallback outside the [locale] segment, no router context to rely on */}
            <a
              href="/"
              style={{
                background: '#1d1d1f',
                color: '#fff',
                textDecoration: 'none',
                borderRadius: 8,
                padding: '8px 16px',
                fontSize: 14,
                fontWeight: 500,
                display: 'inline-block',
              }}
            >
              Ir al inicio
            </a>
          </div>
        </main>
      </body>
    </html>
  )
}
