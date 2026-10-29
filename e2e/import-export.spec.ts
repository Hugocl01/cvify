import { expect, test } from '@playwright/test'
import { fixture, inputValues } from './helpers'

test.describe('importing a CV', () => {
  test('from a Word (.docx) file', async ({ page }) => {
    await page.goto('/editor')
    await page.locator('input[type=file][accept*="docx"]').setInputFiles(fixture('cv.docx'))
    await expect(page.getByText('Importado «Marcos Delgado Ruiz»')).toBeVisible()
    await expect.poll(() => inputValues(page)).toEqual(expect.arrayContaining(['Marcos Delgado Ruiz', 'marcos@correo.es', 'Sevilla']))
  })

  test('from a LinkedIn-style PDF', async ({ page }) => {
    await page.goto('/editor')
    await page.locator('input[type=file][accept*="pdf"]').setInputFiles(fixture('linkedin.pdf'))
    await expect(page.getByText('Importado «Daniel Ortega»')).toBeVisible({ timeout: 15_000 })
    await expect.poll(() => inputValues(page)).toEqual(expect.arrayContaining(['Daniel Ortega', 'Senior Software Engineer', 'daniel.ortega@example.com']))
  })

  test('from a JSON Resume file', async ({ page }) => {
    await page.goto('/editor')
    await page.locator('input[type=file][accept*="json"]').setInputFiles(fixture('jsonresume.json'))
    await expect(page.getByText('"Richard Hendriks" importado')).toBeVisible()
    await expect.poll(() => inputValues(page)).toEqual(expect.arrayContaining(['Richard Hendriks', 'Programmer', 'San Francisco, CA']))
  })

  test('rejects a file that is not a CV', async ({ page }) => {
    await page.goto('/editor')
    await page.locator('input[type=file][accept*="json"]').setInputFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{"hola":1}') })
    await expect(page.getByText('El archivo no parece un CV exportado desde CVify.')).toBeVisible()
  })
})

test.describe('exporting', () => {
  test('downloads a Word file', async ({ page }) => {
    await page.goto('/editor')
    await page.getByRole('button', { name: 'Cargar CV de ejemplo' }).click()
    await page.getByRole('button', { name: 'Descargar' }).click()
    const download = page.waitForEvent('download')
    await page.getByRole('menuitem', { name: 'Descargar Word' }).click()
    expect((await download).suggestedFilename()).toMatch(/\.docx$/)
  })

  test('downloads a PDF', async ({ page }) => {
    await page.goto('/editor')
    await page.getByRole('button', { name: 'Cargar CV de ejemplo' }).click()
    await page.getByRole('button', { name: 'Descargar' }).click()
    const download = page.waitForEvent('download', { timeout: 30_000 })
    await page.getByRole('menuitem', { name: 'Descargar PDF' }).click()
    expect((await download).suggestedFilename()).toMatch(/\.pdf$/)
  })
})
