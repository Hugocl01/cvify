import { expect, test } from './fixtures'
import { statSync } from 'node:fs'
import type { Page } from '@playwright/test'
import { fixture, inputValues, readPdf } from './helpers'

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

  // The pages are screenshots, so without an invisible text layer the file would be unreadable to an
  // applicant-tracking system and impossible to select or search.
  test('the PDF carries the CV as real, readable text', async ({ page }) => {
    await page.goto('/editor')
    await page.getByRole('button', { name: 'Cargar CV de ejemplo' }).click()
    const name = await page.getByLabel('Nombre completo').inputValue()
    expect(name).not.toBe('')

    await page.getByRole('button', { name: 'Descargar' }).click()
    const download = page.waitForEvent('download', { timeout: 30_000 })
    await page.getByRole('menuitem', { name: 'Descargar PDF' }).click()
    const pdf = await readPdf(await (await download).path())

    const normalized = pdf.text.replace(/\s+/g, ' ')
    expect(normalized).toContain(name)
    expect(normalized).toMatch(/[\w.+-]+@[\w-]+\.[\w.]+/) // the e-mail address, intact
    expect(pdf.text.length).toBeGreaterThan(500)
  })

  /** Picks a template in the editor, downloads the PDF and reads it back the way an ATS would. */
  async function exportAs(page: Page, template: RegExp) {
    await page.getByRole('button', { name: 'Plantilla' }).click()
    await page.getByRole('button', { name: template }).first().click()
    await page.keyboard.press('Escape')
    await page.getByRole('button', { name: 'Descargar' }).click()
    const download = page.waitForEvent('download', { timeout: 30_000 })
    await page.getByRole('menuitem', { name: 'Descargar PDF' }).click()
    const file = await (await download).path()
    return { ...(await readPdf(file)), kb: statSync(file).size / 1024 }
  }

  test('a simple template becomes a real vector PDF: no pictures, a few KB, all the text', async ({ page }) => {
    await page.goto('/editor')
    await page.getByRole('button', { name: 'Cargar CV de ejemplo' }).click()
    const name = await page.getByLabel('Nombre completo').inputValue()

    for (const template of [/^ATS Básico/, /^ATS Compacto/, /^Monocromo/]) {
      const pdf = await exportAs(page, template)
      expect(pdf.images, String(template)).toBe(0)
      expect(pdf.kb, String(template)).toBeLessThan(60)
      expect(pdf.text.replace(/\s+/g, ' ')).toContain(name)
      expect(pdf.text.length).toBeGreaterThan(500)
    }
  })

  test('a template with photos, cards or colour is a picture of the page, with the text laid over it', async ({ page }) => {
    await page.goto('/editor')
    await page.getByRole('button', { name: 'Cargar CV de ejemplo' }).click()
    const name = await page.getByLabel('Nombre completo').inputValue()

    for (const template of [/^Creativo/, /^Tarjetas/, /^Developer/]) {
      const pdf = await exportAs(page, template)
      expect(pdf.images, String(template)).toBeGreaterThan(0)
      expect(pdf.text.replace(/\s+/g, ' ')).toContain(name)
    }
  })

  test('names with letters beyond Latin-1 keep them, in both kinds of PDF', async ({ page }) => {
    await page.goto('/editor')
    await page.getByRole('button', { name: 'Cargar CV de ejemplo' }).click()
    await page.getByLabel('Nombre completo').fill('Łukasz Żółć Иванов')
    await page.waitForTimeout(600)

    for (const template of [/^ATS Básico/, /^Creativo/]) {
      const pdf = await exportAs(page, template)
      const text = pdf.text.replace(/\s+/g, ' ')
      expect(text, String(template)).toContain('Łukasz')
      expect(text, String(template)).toContain('Иванов')
    }
  })
})
