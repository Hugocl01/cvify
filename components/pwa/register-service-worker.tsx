'use client'

import { useEffect } from 'react'
import { useTranslations } from 'next-intl'
import { toast } from 'sonner'

// The screens that should work offline from the first visit (the worker also caches their assets).
const WARM_PATHS = ['/', '/editor', '/templates', '/dashboard', '/applications', '/share']

/**
 * Registers public/sw.js — see that file for the caching strategy. Mounted once in the root layout so
 * it covers every locale/route on the origin. It also (a) asks the worker to cache the main screens
 * after the page has loaded, so offline works from the first visit, and (b) tells the user when the
 * connection drops or returns.
 *
 * Production only: `next dev` recompiles constantly and its chunk/RSC URLs aren't stable across
 * restarts, so a worker installed during dev caches a shell that stops matching the server the moment
 * it restarts — a reload that then fails to fetch a never-cached chunk can trip the browser's own
 * chunk-load-error recovery, which reloads into the exact same stale cache and fails again, forever.
 */
export function RegisterServiceWorker() {
  const t = useTranslations('common')

  useEffect(() => {
    if (!('serviceWorker' in navigator)) return

    if (process.env.NODE_ENV !== 'production') {
      // Self-heal browsers that already installed the worker from a dev session.
      navigator.serviceWorker.getRegistrations().then((regs) => {
        for (const reg of regs) reg.unregister()
      })
      if (typeof caches !== 'undefined') {
        caches.keys().then((keys) => keys.forEach((key) => caches.delete(key)))
      }
      return
    }

    const onMessage = (event: MessageEvent) => {
      if (event.data?.type === 'warmed') document.documentElement.dataset.offlineReady = 'true'
    }
    navigator.serviceWorker.addEventListener('message', onMessage)

    const warm = async () => {
      // Be a good guest on metered or slow connections: only the visited pages get cached there.
      const connection = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection
      if (connection?.saveData || /(^|-)2g$/.test(connection?.effectiveType ?? '')) return
      const registration = await navigator.serviceWorker.ready
      registration.active?.postMessage({ type: 'warm', urls: WARM_PATHS })
    }

    navigator.serviceWorker
      .register('/sw.js')
      .then(() => {
        // After load, when the browser is idle, so it never competes with the page itself.
        const schedule = (window as Window & { requestIdleCallback?: (cb: () => void) => void }).requestIdleCallback ?? ((cb: () => void) => setTimeout(cb, 2000))
        schedule(() => void warm())
      })
      .catch((error) => console.error('Service worker registration failed:', error))

    const goOffline = () => toast(t('offlineNow'), { id: 'connection', duration: 6000 })
    const goOnline = () => toast.success(t('backOnline'), { id: 'connection', duration: 3000 })
    window.addEventListener('offline', goOffline)
    window.addEventListener('online', goOnline)
    return () => {
      navigator.serviceWorker.removeEventListener('message', onMessage)
      window.removeEventListener('offline', goOffline)
      window.removeEventListener('online', goOnline)
    }
  }, [t])

  return null
}
