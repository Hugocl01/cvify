import { expect, test, type Page } from '@playwright/test'
import { openEditorWithSample } from './helpers'

const seed = (page: Page, followUpDate: string) =>
  page.addInitScript((date) => {
    if (localStorage.getItem('cvify-applications')) return
    localStorage.setItem(
      'cvify-applications',
      JSON.stringify([{ id: 'a1', company: 'Globex', role: 'Data engineer', status: 'applied', url: '', date: '2026-10-01', notes: '', followUpDate: date, resumeId: '', letterId: '', updatedAt: 1 }]),
    )
  }, followUpDate)

test.describe('applications tracker', () => {
  test('add, advance and see it in the right column', async ({ page }) => {
    await page.goto('/applications')
    await page.getByRole('button', { name: 'Añadir mi primera candidatura' }).click()
    await page.getByLabel('Empresa').fill('Globex')
    await page.getByLabel('Puesto', { exact: true }).fill('Ingeniera de datos')
    await page.getByRole('dialog').getByRole('button', { name: 'Guardar' }).click()

    await page.getByRole('button', { name: 'Pasar a Entrevista' }).click()
    const column = page.getByRole('region', { name: 'Entrevista' })
    await expect(column).toContainText('Globex')
    await expect(page.getByText('100%')).toBeVisible() // 1 of 1 sent application reached the interview stage
  })

  test('a due follow-up raises a banner and a badge in the nav, and can be dismissed', async ({ page }) => {
    await seed(page, '2000-01-01')
    await page.goto('/applications')
    await expect(page.getByRole('status').filter({ hasText: 'necesita seguimiento' })).toBeVisible()
    await expect(page.getByRole('navigation', { name: 'Navegación principal' })).toContainText('1 seguimiento pendiente')

    await page.getByRole('button', { name: /Hecho · \+7 días/ }).click()
    await expect(page.getByRole('status').filter({ hasText: 'necesita seguimiento' })).toHaveCount(0)
  })

  test('follow-ups can be downloaded as a calendar file', async ({ page }) => {
    await seed(page, '2030-03-15')
    await page.goto('/applications')
    const download = page.waitForEvent('download')
    await page.getByRole('button', { name: 'Añadir 1 seguimiento al calendario' }).click()
    const file = await download
    expect(file.suggestedFilename()).toBe('cvify-seguimientos.ics')
    const ics = await (await file.createReadStream()).toArray().then((chunks) => Buffer.concat(chunks).toString('utf8'))
    expect(ics).toContain('BEGIN:VCALENDAR')
    expect(ics).toContain('DTSTART;VALUE=DATE:20300315')
    expect(ics).toContain('SUMMARY:Seguimiento: Data engineer · Globex')
  })

  test('logging an application from the editor links the CV', async ({ page }) => {
    await openEditorWithSample(page)
    await page.getByRole('button', { name: 'Mi CV' }).click()
    await page.getByRole('menuitem', { name: 'Registrar candidatura' }).click()
    const dialog = page.getByRole('dialog')
    await dialog.getByLabel('Empresa').fill('Initech')
    await dialog.getByRole('button', { name: 'Guardar' }).click()
    await page.getByRole('button', { name: 'Ver candidaturas' }).click()
    await expect(page).toHaveURL(/\/applications/)
    await expect(page.getByText('Initech')).toBeVisible()
    await expect(page.locator('article').filter({ hasText: 'Initech' }).getByRole('button', { name: 'Mi CV' })).toBeVisible()
  })
})
