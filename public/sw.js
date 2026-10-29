// CVify service worker: keeps the app usable offline.
//
//   * First visit: the page asks (via postMessage) to "warm" the cache. The worker fetches the main
//     screens and crawls their JS/CSS/font references, so editor, gallery, dashboard and tracker work
//     offline even if they were never opened. Everything the user does is stored locally anyway
//     (IndexedDB), so a cached shell is all that was missing.
//   * Navigations: network first (an online visit always sees the latest deploy), cached copy when offline,
//     and /offline.html for a page that was never cached.
//   * Next's data requests (RSC payloads): network first too. Serving an old payload cache-first would
//     show stale content forever after a deploy.
//   * Build assets (/_next/static, content-hashed): cache first — a new build never reuses a URL.
//
// Bump VERSION to drop every old cache.
const VERSION = 'v2'
const PAGES = `cvify-pages-${VERSION}`
const ASSETS = `cvify-assets-${VERSION}`
const OFFLINE_URL = '/offline.html'

// Never intercept: the worker itself, analytics beacons, and API calls (share links must hit the network).
const BYPASS = [/^\/sw\.js$/, /^\/_vercel\//, /^\/api\//]

const MAX_WARM_FILES = 400
const ASSET_REF = /(?:\/_next\/)?static\/[A-Za-z0-9_\-./~%@+=]+\.(?:js|mjs|css|woff2?|wasm)/g

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(PAGES).then((cache) => cache.add(OFFLINE_URL)).then(() => self.skipWaiting()))
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== PAGES && key !== ASSETS).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('message', (event) => {
  if (event.data?.type !== 'warm' || !Array.isArray(event.data.urls)) return
  const source = event.source
  event.waitUntil(
    warm(event.data.urls)
      .then((count) => source?.postMessage({ type: 'warmed', count }))
      .catch(() => {}),
  )
})

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET') return

  const url = new URL(request.url)
  if (url.origin !== self.location.origin) return
  if (BYPASS.some((pattern) => pattern.test(url.pathname))) return

  if (request.mode === 'navigate') {
    event.respondWith(navigate(request))
  } else if (isRscRequest(request, url)) {
    event.respondWith(networkFirst(request, ASSETS))
  } else if (url.pathname.startsWith('/_next/static/')) {
    event.respondWith(cacheFirst(request))
  } else {
    event.respondWith(staleWhileRevalidate(request))
  }
})

const isRscRequest = (request, url) => request.headers.get('RSC') === '1' || url.searchParams.has('_rsc')

// Pages are keyed by pathname only: `/editor?x=1` and `/editor` are the same document.
const pageKey = (url) => new Request(new URL(url).origin + new URL(url).pathname)

async function navigate(request) {
  const cache = await caches.open(PAGES)
  try {
    const response = await fetch(request)
    if (response.ok && !response.redirected) cache.put(pageKey(request.url), response.clone())
    return response
  } catch {
    return (await cache.match(pageKey(request.url))) || (await cache.match(OFFLINE_URL)) || Response.error()
  }
}

async function networkFirst(request, cacheName) {
  const cache = await caches.open(cacheName)
  try {
    const response = await fetch(request)
    if (response.ok) cache.put(request, response.clone())
    return response
  } catch {
    return (await cache.match(request)) || Response.error()
  }
}

async function cacheFirst(request) {
  const cache = await caches.open(ASSETS)
  const cached = await cache.match(request)
  if (cached) return cached
  try {
    const response = await fetch(request)
    if (response.ok) cache.put(request, response.clone())
    return response
  } catch {
    return Response.error()
  }
}

async function staleWhileRevalidate(request) {
  const cache = await caches.open(ASSETS)
  const cached = await cache.match(request)
  const network = fetch(request)
    .then((response) => {
      if (response.ok) cache.put(request, response.clone())
      return response
    })
    .catch(() => undefined)
  return cached || (await network) || Response.error()
}

/** Fetches the given pages and every build asset they (transitively) reference. Returns how many files were stored. */
async function warm(urls) {
  const pages = await caches.open(PAGES)
  const assets = await caches.open(ASSETS)
  const queue = []
  const seen = new Set()
  let stored = 0

  const enqueue = (text) => {
    for (const match of text.matchAll(ASSET_REF)) {
      const path = match[0].startsWith('/') ? match[0] : `/_next/${match[0]}`
      if (!seen.has(path)) {
        seen.add(path)
        queue.push(path)
      }
    }
  }

  for (const path of urls) {
    try {
      const response = await fetch(path, { credentials: 'same-origin' })
      if (!response.ok || response.redirected) continue
      await pages.put(pageKey(self.location.origin + path), response.clone())
      stored++
      enqueue(await response.text())
    } catch {
      // Offline or the page doesn't exist: skip it.
    }
  }

  // Breadth-first over scripts and styles (they name the lazy chunks they can load), a few at a time.
  while (queue.length > 0 && stored < MAX_WARM_FILES) {
    const batch = queue.splice(0, 6)
    await Promise.all(
      batch.map(async (path) => {
        try {
          const request = new Request(path)
          const cached = await assets.match(request)
          const response = cached || (await fetch(request))
          if (!response.ok) return
          if (!cached) {
            await assets.put(request, response.clone())
            stored++
          }
          if (/\.(?:js|mjs|css)$/.test(path)) enqueue(await response.clone().text())
        } catch {
          // A missing chunk shouldn't abort the rest.
        }
      }),
    )
  }
  return stored
}
