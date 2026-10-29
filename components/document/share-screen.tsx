'use client'

import { useEffect, useState } from 'react'
import { useTranslations } from 'next-intl'
import { m } from 'motion/react'
import { FileDown, LinkIcon, Loader2 } from 'lucide-react'
import { Link } from '@/i18n/routing'
import { Button } from '@/components/ui/button'
import { Empty, EmptyHeader, EmptyMedia, EmptyTitle, EmptyDescription, EmptyContent } from '@/components/ui/empty'
import { BrandLoader } from '@/components/marketing/brand-loader'
import { SiteNav } from '@/components/marketing/site-nav'
import { Footer } from '@/components/marketing/footer'
import { ResumePreview } from '@/components/resume/resume-preview'
import { CoverLetterPreview } from '@/components/cover-letter/cover-letter-preview'
import { parseShareFragment } from '@/lib/share-link'
import { loadShortShare } from '@/lib/short-links'
import { downloadPagesAsPdf } from '@/lib/pdf-export'
import { slugifyFileName } from '@/lib/document-io'
import type { CvifyDocument } from '@/types/document'

type Status = 'loading' | 'invalid' | 'ready'

/**
 * Renders whatever document is encoded in the URL's `#` fragment — nothing
 * is fetched from a server, the fragment is decompressed and normalized
 * entirely in the recipient's browser (see lib/share-link.ts). Read-only: no
 * edit chrome, no localStorage write, just a preview and a CTA to build one.
 */
export function ShareScreen({ shortId }: { shortId?: string } = {}) {
  const t = useTranslations('share')
  const [status, setStatus] = useState<Status>('loading')
  const [doc, setDoc] = useState<CvifyDocument | null>(null)
  const [downloading, setDownloading] = useState(false)

  useEffect(() => {
    let cancelled = false

    // The document is either in the fragment itself (/share#…) or, for a short link (/s/<id>#<key>),
    // fetched as ciphertext and decrypted here with the key from the fragment.
    const load = async () => {
      const fragment = window.location.hash.slice(1)
      const payload = shortId ? await loadShortShare(shortId, fragment) : fragment
      const parsed = payload ? parseShareFragment(payload) : null
      if (cancelled) return
      if (parsed) {
        setDoc(parsed)
        setStatus('ready')
      } else {
        setDoc(null)
        setStatus('invalid')
      }
    }
    void load()
    // The hash can change without a full navigation (e.g. going from one share link to another while
    // already on the page) — without this, it would keep showing the previously-loaded document.
    const onHashChange = () => void load()
    window.addEventListener('hashchange', onHashChange)
    return () => {
      cancelled = true
      window.removeEventListener('hashchange', onHashChange)
    }
  }, [shortId])

  if (status === 'loading') {
    return (
      <BrandLoader />
    )
  }

  if (status === 'invalid' || !doc) {
    return (
      <div className="min-h-screen bg-background flex flex-col">
        <SiteNav />
        <main id="main" tabIndex={-1} className="flex-1 flex items-center justify-center px-6 py-16 outline-none">
          <Empty className="border rounded-xl max-w-md md:p-10">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <LinkIcon />
              </EmptyMedia>
              <EmptyTitle role="heading" aria-level={1}>{shortId ? t('expiredTitle') : t('invalidTitle')}</EmptyTitle>
              <EmptyDescription>{shortId ? t('expiredBody') : t('invalidBody')}</EmptyDescription>
            </EmptyHeader>
            <EmptyContent>
              <Button asChild>
                <Link href="/">{t('createYourOwnCta')}</Link>
              </Button>
            </EmptyContent>
          </Empty>
        </main>
        <Footer />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <SiteNav />
      <main id="main" tabIndex={-1} className="flex-1 px-6 py-10 outline-none">
        <div className="max-w-3xl mx-auto mb-6 flex items-center justify-between gap-4">
          <p className="text-sm text-muted-foreground">{t('viewingLabel')}</p>
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              disabled={downloading}
              onClick={async () => {
                setDownloading(true)
                try {
                  const name = doc.kind === 'resume' ? doc.data.personalInfo.fullName : doc.data.signatureName || doc.data.personalInfo.fullName
                  await downloadPagesAsPdf(slugifyFileName(name, doc.kind === 'resume' ? 'cv' : 'carta'))
                } finally {
                  setDownloading(false)
                }
              }}
            >
              {downloading ? <Loader2 className="animate-spin" /> : <FileDown />}
              {t('downloadPdf')}
            </Button>
            <Button asChild size="sm">
              <Link href="/">{t('createYourOwnCta')}</Link>
            </Button>
          </div>
        </div>
        <m.div
          initial={{ opacity: 0, y: 36, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1], delay: 0.1 }}
          className="max-w-3xl mx-auto"
        >
          {doc.kind === 'resume' ? (
            <ResumePreview data={doc.data} settings={doc.settings} />
          ) : (
            <CoverLetterPreview data={doc.data} settings={doc.settings} />
          )}
        </m.div>
      </main>
      <Footer />
    </div>
  )
}
