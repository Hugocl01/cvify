import { expect, test } from './fixtures'
import { inputValues, storedDocumentNames } from './helpers'

test('documents saved by the old localStorage version migrate to IndexedDB', async ({ page }) => {
  await page.goto('/')
  await page.evaluate(() => {
    const legacy = { kind: 'resume', id: 'legacy-1', name: 'CV antiguo', updatedAt: 1, data: { personalInfo: { fullName: 'Persona Antigua' }, experiences: [] }, settings: {} }
    localStorage.clear()
    localStorage.setItem('cvify-documents', JSON.stringify([legacy]))
    localStorage.setItem('cvify-active-id', 'legacy-1')
  })

  await page.goto('/editor')
  await expect.poll(() => inputValues(page)).toContain('Persona Antigua')
  expect(await page.evaluate(() => localStorage.getItem('cvify-documents'))).toBeNull()
  await expect.poll(() => storedDocumentNames(page)).toEqual(['CV antiguo']) // the write to IndexedDB lands a moment after the page shows it
})

test('a document far beyond localStorage’s 5 MB still saves', async ({ page }) => {
  test.slow() // 6 MB through the file chooser and IndexedDB: long enough to time out when the whole suite runs at once
  // An embedded photo is how a CV really gets that big. Import one (~6 MB of base64) and check it persists.
  const huge = { app: 'cvify', kind: 'resume', name: 'Foto enorme', data: { personalInfo: { fullName: 'Persona Con Foto', photo: `data:image/png;base64,${'A'.repeat(6 * 1024 * 1024)}` }, experiences: [] }, settings: {} }
  await page.goto('/editor')
  await page.locator('input[type=file][accept*="json"]').setInputFiles({ name: 'foto.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(huge)) })
  await expect(page.getByText('"Foto enorme" importado')).toBeVisible({ timeout: 20_000 })

  await expect.poll(() => storedDocumentNames(page), { timeout: 20_000 }).toContain('Foto enorme')
  await page.reload()
  await expect.poll(() => inputValues(page), { timeout: 20_000 }).toContain('Persona Con Foto')
})

test('the dashboard can export everything and import it back', async ({ page }) => {
  await page.goto('/editor')
  await page.getByRole('button', { name: 'Cargar CV de ejemplo' }).click()
  await expect(page.getByRole('status').filter({ hasText: 'Guardado' })).toBeVisible()

  await page.goto('/dashboard')
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Exportar todo' }).click()
  const file = await download
  expect(file.suggestedFilename()).toBe('cvify-backup.json')
  const path = await file.path()

  await page.locator('input[type=file]').setInputFiles(path!)
  await expect(page.getByText(/documento(s)? importado/)).toBeVisible()
  await expect(page.locator('article, [class*="rounded-2xl"]').filter({ hasText: 'Mi CV' }).first()).toBeVisible()
})
