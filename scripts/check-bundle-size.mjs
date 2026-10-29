#!/usr/bin/env node
// Performance budget: how much JavaScript each page loads up front (gzipped), and a guard that the
// heavy, rarely-used libraries (PDF/Word export, PDF import) stay out of those initial bundles.
//
//   pnpm build && pnpm perf            check against scripts/bundle-budgets.json
//   pnpm perf --update                 rewrite the budgets from the current build (+10% headroom)
//
// Works from the prerendered HTML in .next/server/app: every <script src> / preload of a
// /_next/static chunk is part of that page's initial load.
import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'

const root = process.cwd()
const appDir = path.join(root, '.next/server/app')
const budgetFile = path.join(root, 'scripts/bundle-budgets.json')
const update = process.argv.includes('--update')

// Routes to measure, as prerendered files (the default locale is unprefixed, hence es.html for "/").
const ROUTES = {
  '/': 'es.html',
  '/templates': 'es/templates.html',
  '/dashboard': 'es/dashboard.html',
  '/applications': 'es/applications.html',
  '/editor': 'es/editor.html',
  '/share': 'es/share.html',
}

// Substrings that identify a heavy library inside a chunk. If one appears in a page's initial
// chunks it has leaked out of its lazy import. (The markers are strings from inside each library — not
// from CVify's own code, which names the libraries when it lazy-loads them.)
const HEAVY = { pdfjs: 'PDFDocumentLoadingTask', jspdf: 'jsPDF.API', docx: 'w:document', fflate: 'invalid zip data' }

if (!fs.existsSync(appDir)) {
  console.error('No build found. Run `pnpm build` first.')
  process.exit(2)
}

const gzipKb = (buf) => zlib.gzipSync(buf, { level: 9 }).length / 1024
const cache = new Map()
const chunkInfo = (url) => {
  if (!cache.has(url)) {
    const file = path.join(root, '.next', url.replace(/^\/_next\//, '').split('?')[0])
    const buf = fs.existsSync(file) ? fs.readFileSync(file) : Buffer.alloc(0)
    const text = buf.toString('utf8')
    cache.set(url, { kb: gzipKb(buf), heavy: Object.entries(HEAVY).filter(([, marker]) => text.includes(marker)).map(([name]) => name) })
  }
  return cache.get(url)
}

const budgets = fs.existsSync(budgetFile) ? JSON.parse(fs.readFileSync(budgetFile, 'utf8')) : {}
const next = {}
let failed = false

console.log('route'.padEnd(16), 'initial JS (gzip)'.padEnd(20), 'budget'.padEnd(10), 'heavy libs in initial load')
for (const [route, file] of Object.entries(ROUTES)) {
  const htmlPath = path.join(appDir, file)
  if (!fs.existsSync(htmlPath)) {
    console.log(route.padEnd(16), 'not prerendered — skipped')
    continue
  }
  const html = fs.readFileSync(htmlPath, 'utf8')
  // Only what the document itself loads: <script src> and preloaded scripts. (The inline flight data
  // also mentions lazy chunks by name, which is not the same as downloading them.)
  const tagUrls = [...html.matchAll(/<(?:script|link)\b[^>]*?(?:src|href)="(\/_next\/static\/[^"]+?\.js)[^"]*"[^>]*>/g)].map((m) => m[1])
  const urls = [...new Set(tagUrls)]
  const total = urls.reduce((sum, url) => sum + chunkInfo(url).kb, 0)
  const leaked = [...new Set(urls.flatMap((url) => chunkInfo(url).heavy))]
  const budget = budgets[route]
  const over = budget !== undefined && total > budget
  next[route] = Math.ceil(total * 1.1)

  if (over || leaked.length > 0) failed = true
  console.log(
    route.padEnd(16),
    `${total.toFixed(0)} KB`.padEnd(20),
    (budget !== undefined ? `${budget} KB` : '—').padEnd(10),
    leaked.length ? `LEAK: ${leaked.join(', ')}` : 'none',
    over ? '  ← over budget' : '',
  )
}

if (update) {
  fs.writeFileSync(budgetFile, JSON.stringify(next, null, 2) + '\n')
  console.log(`\nBudgets written to ${path.relative(root, budgetFile)}`)
  process.exit(0)
}
if (failed) {
  console.error('\nBudget check failed.')
  process.exit(1)
}
console.log('\nWithin budget.')
