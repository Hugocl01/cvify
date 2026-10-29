import { expect, test } from '@playwright/test'
import { openEditorWithSample } from './helpers'

test('a share link renders a read-only copy that can be downloaded as PDF', async ({ page, context }) => {
  await openEditorWithSample(page)
  await page.getByRole('button', { name: 'Mi CV' }).click()
  await page.getByRole('menuitem', { name: 'Compartir' }).click()

  const dialog = page.getByRole('dialog')
  const url = await dialog.getByRole('textbox').inputValue()
  await expect(dialog.getByText(/\d+ caracteres/)).toBeVisible()
  // Empty fields are stripped, so even a full sample CV stays well under what chat apps cut off.
  expect(url.length).toBeLessThan(2400)

  const shared = await context.newPage()
  await shared.goto(url)
  await expect(shared.getByText('Estás viendo un documento compartido')).toBeVisible()
  await expect(shared.locator('.resume-page').first()).toBeVisible()
  await expect(shared.getByRole('button', { name: 'Descargar PDF' })).toBeVisible()
})

test('a broken share link shows a friendly error', async ({ page }) => {
  await page.goto('/share#no-es-un-enlace-valido')
  await expect(page.getByText('Enlace no válido')).toBeVisible()
})
