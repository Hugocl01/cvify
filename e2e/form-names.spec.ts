import { expect, test, type Page } from '@playwright/test'
import { openEditorWithSample } from './helpers'

// axe accepts a placeholder as a name, but a screen reader only reads it while the field is empty and
// browsers don't treat it as a label. Every control must have a real one.

/** Controls with no aria-label, aria-labelledby, <label> or title: a placeholder doesn't count. */
async function unnamedControls(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const named = (el: Element) => {
      if (el.getAttribute('aria-label')?.trim() || el.getAttribute('title')?.trim()) return true
      const labelledby = el.getAttribute('aria-labelledby')
      if (labelledby?.split(' ').some((id) => document.getElementById(id)?.textContent?.trim())) return true
      const id = el.getAttribute('id')
      if (id && document.querySelector(`label[for="${CSS.escape(id)}"]`)?.textContent?.trim()) return true
      return Boolean(el.closest('label')?.textContent?.trim())
    }
    const controls = document.querySelectorAll('input:not([type=hidden]):not([type=file]), textarea, select, [role=combobox], [role=switch], [role=checkbox], [role=slider]')
    // Radix keeps a hidden native <select> beside each custom one (aria-hidden): not something a person reaches.
    return [...controls].filter((el) => !el.closest('[aria-hidden=true]') && !named(el)).map((el) => `${el.tagName.toLowerCase()} placeholder="${el.getAttribute('placeholder') ?? ''}"`)
  })
}

async function openEveryAccordion(page: Page) {
  for (const trigger of await page.locator('[data-slot=accordion-trigger]').all()) await trigger.click({ force: true })
  await page.waitForTimeout(500)
}

test('every field of the CV form has a name', async ({ page }) => {
  await openEditorWithSample(page)
  await openEveryAccordion(page)
  await expect.poll(() => unnamedControls(page)).toEqual([])
})

test('every field of the cover letter form has a name', async ({ page }) => {
  await openEditorWithSample(page)
  await page.getByRole('button', { name: 'Adaptar' }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByRole('textbox').first().fill('Buscamos persona para gestión de proyectos y análisis de datos.')
  await dialog.getByPlaceholder('Empresa').fill('Initech')
  await dialog.getByRole('button', { name: 'Crear borrador de carta' }).click()
  await expect(page.getByText('Borrador creado')).toBeVisible()
  await openEveryAccordion(page)
  await expect.poll(() => unnamedControls(page)).toEqual([])
})

test('the dashboard and the applications board have named fields', async ({ page }) => {
  await openEditorWithSample(page)
  await page.goto('/dashboard')
  await expect(page.getByRole('searchbox').or(page.getByLabel('Buscar documentos'))).toBeVisible()
  expect(await unnamedControls(page)).toEqual([])

  await page.goto('/applications')
  await page.getByRole('button', { name: /Añadir|Nueva|candidatura/i }).first().click()
  await expect(page.getByRole('dialog')).toBeVisible()
  expect(await unnamedControls(page)).toEqual([])
})
