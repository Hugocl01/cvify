import type { Metadata } from 'next'
import { Geist, Geist_Mono, Inter, Lora, IBM_Plex_Mono, Playfair_Display, Quicksand, Outfit, Newsreader } from 'next/font/google'
import { Analytics } from '@vercel/analytics/next'
import { ThemeProvider } from '@/components/theme-provider'
import { Toaster } from '@/components/ui/sonner'
import './globals.css'

const _geist = Geist({ subsets: ["latin"] });
const _geistMono = Geist_Mono({ subsets: ["latin"] });

// Editorial serif for the app chrome (wordmark, section headers, display text).
const editorial = Newsreader({
  subsets: ['latin'],
  weight: ['400', '500'],
  style: ['normal', 'italic'],
  variable: '--font-editorial-family',
})

// Loaded so their @font-face is available for the resume templates (see FONT_FAMILY_STACKS
// in resume-preview.tsx). Not applied via className/variable, same pattern as Geist above.
const _inter = Inter({ subsets: ['latin'] })
const _lora = Lora({ subsets: ['latin'] })
const _ibmPlexMono = IBM_Plex_Mono({ subsets: ['latin'], weight: ['400', '500', '600'] })
const _playfairDisplay = Playfair_Display({ subsets: ['latin'] })
const _quicksand = Quicksand({ subsets: ['latin'] })
const _outfit = Outfit({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'CVify - Crea tu currículum profesional',
  description: 'Crea currículums profesionales con vista previa en tiempo real, 24 plantillas, paginación real y exportación a PDF.',
  icons: {
    icon: [
      {
        url: '/icon-light-32x32.png',
        media: '(prefers-color-scheme: light)',
      },
      {
        url: '/icon-dark-32x32.png',
        media: '(prefers-color-scheme: dark)',
      },
      {
        url: '/icon.svg',
        type: 'image/svg+xml',
      },
    ],
    apple: '/apple-icon.png',
  },
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="es" suppressHydrationWarning className={editorial.variable}>
      <body className="font-sans antialiased">
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
          {children}
          <Toaster />
          <Analytics />
        </ThemeProvider>
      </body>
    </html>
  )
}
