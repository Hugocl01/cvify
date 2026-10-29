import { expect, type Page } from '@playwright/test'
import path from 'node:path'

// Playwright runs from the repo root.
export const fixture = (name: string) => path.join(process.cwd(), 'e2e', 'fixtures', name)

/** Opens the editor with a fresh (empty) CV and fills it with the built-in sample. */
export async function openEditorWithSample(page: Page) {
  await page.goto('/editor')
  await page.getByRole('button', { name: 'Cargar CV de ejemplo' }).click()
  await expect(page.getByRole('status').filter({ hasText: 'Guardado' })).toBeVisible()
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
