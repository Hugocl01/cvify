import { expect, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import path from 'node:path'

// Playwright runs from the repo root.
export const fixture = (name: string) => path.join(process.cwd(), 'e2e', 'fixtures', name)

/** Opens the editor with a fresh (empty) CV and fills it with the built-in sample. */
export async function openEditorWithSample(page: Page) {
  await page.goto('/editor')
  await page.getByRole('button', { name: 'Cargar CV de ejemplo' }).click()
  await expect(page.getByRole('status').filter({ hasText: 'Guardado' })).toBeVisible()
}

/** Waits until the editor has stored at least one version-history snapshot (taken on the debounced save after an edit). */
export async function waitForSnapshot(page: Page) {
  await expect
    .poll(
      () =>
        page.evaluate(async () => {
          // Opening a database that doesn't exist yet would create it empty, so look before opening.
          if (!(await indexedDB.databases()).some((db) => db.name === 'cvify-history')) return false
          return new Promise<boolean>((resolve) => {
            const request = indexedDB.open('cvify-history')
            request.onerror = () => resolve(false)
            request.onsuccess = () => {
              const db = request.result
              if (!db.objectStoreNames.contains('snapshots')) {
                db.close()
                return resolve(false)
              }
              const count = db.transaction('snapshots').objectStore('snapshots').count()
              count.onsuccess = () => {
                db.close()
                resolve(count.result > 0)
              }
              count.onerror = () => {
                db.close()
                resolve(false)
              }
            }
          })
        }),
      { timeout: 10_000 },
    )
    .toBe(true)
}

/** All text inputs' current values, in DOM order — handy for asserting what an import filled in. */
export async function inputValues(page: Page): Promise<string[]> {
  return page.locator('input').evaluateAll((els) => (els as HTMLInputElement[]).map((el) => el.value).filter(Boolean))
}

/** Reads IndexedDB's document records (the editor's persistent store). */
export async function storedDocumentNames(page: Page): Promise<string[]> {
  return page.evaluate(
    () =>
      new Promise<string[]>((resolve, reject) => {
        const open = indexedDB.open('cvify')
        open.onerror = () => reject(open.error)
        open.onsuccess = () => {
          const db = open.result
          if (!db.objectStoreNames.contains('documents')) return resolve([])
          const all = db.transaction('documents').objectStore('documents').getAll()
          all.onsuccess = () => resolve((all.result as { order: number; doc: { name: string } }[]).sort((a, b) => a.order - b.order).map((r) => r.doc.name))
        }
      }),
  )
}

/** The text and link annotations of a PDF file on disk — what a text extractor or an ATS would see. */
export async function readPdf(file: string): Promise<{ text: string; links: string[]; pages: number; images: number }> {
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs')
  const doc = await pdfjs.getDocument({ data: new Uint8Array(await readFile(file)), useSystemFonts: true }).promise
  let text = ''
  let images = 0
  const links: string[] = []
  for (let n = 1; n <= doc.numPages; n++) {
    const page = await doc.getPage(n)
    const content = await page.getTextContent()
    text += content.items.map((item) => ('str' in item ? item.str + (item.hasEOL ? '\n' : ' ') : '')).join('') + '\n'
    for (const annotation of await page.getAnnotations()) if (annotation.url) links.push(annotation.url)
    // Pictures drawn on the page: none in a vector PDF, one per page in a screenshot one.
    const { fnArray } = await page.getOperatorList()
    images += fnArray.filter((op) => op === pdfjs.OPS.paintImageXObject || op === pdfjs.OPS.paintInlineImageXObject).length
  }
  return { text, links, pages: doc.numPages, images }
}
