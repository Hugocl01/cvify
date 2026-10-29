import { expect, test } from '@playwright/test'

test.describe('public pages', () => {
  test('landing renders its hero, nav and calls to action', async ({ page }) => {
    await page.goto('/')
    await expect(page.getByRole('heading', { level: 1 })).toContainText('profesionales')
    await expect(page.getByRole('navigation', { name: 'Navegación principal' })).toBeVisible()
    await page.getByRole('link', { name: 'Crear mi CV gratis' }).first().click()
    await expect(page).toHaveURL(/\/templates$/)
  })

  test('the old English URLs redirect to the Spanish pages', async ({ page }) => {
    await page.goto('/en/templates')
    await expect(page).toHaveURL(/\/templates$/)
    await page.goto('/en')
    await expect(page).toHaveURL(/\/$/)
    await expect(page.locator('html')).toHaveAttribute('lang', 'es')
  })

  test('there is no language switcher and no languages counter', async ({ page }) => {
    await page.goto('/')
    await expect(page.getByText('Idioma', { exact: true })).toHaveCount(0)
    await expect(page.getByText('English')).toHaveCount(0)
    await expect(page.getByText('idiomas', { exact: true })).toHaveCount(0)
  })

  test('the counters show the real total of templates', async ({ page }) => {
    // The total according to the gallery (it lists every template the editor offers)…
    await page.goto('/templates')
    const total = Number((await page.getByText(/^\d+ plantillas$/).textContent())!.match(/\d+/)![0])
    expect(total).toBeGreaterThanOrEqual(28)
    expect(await page.getByRole('button', { name: 'Usar para CV' }).count()).toBe(total)

    // …must be what the landing page claims, in the stat counter and in every sentence that mentions it.
    await page.goto('/')
    const stat = page.getByTestId('stat-templates')
    await stat.scrollIntoViewIfNeeded()
    // The visible (animated) number; a second, screen-reader-only copy carries the final value.
    await expect(stat.locator('[aria-hidden]')).toHaveText(String(total), { timeout: 5000 })
    await expect(stat.locator('.sr-only')).toHaveText(String(total))
    await expect(page.getByText(`${total} plantillas, para CV y carta`)).toBeVisible()
    await expect(page.getByText(`Algunas de las ${total} plantillas`)).toBeVisible()
    await expect(page.getByText(new RegExp(`${total} plantillas y exportación`))).toBeVisible()
    await expect(page.getByText(new RegExp(`Explora ${total} diseños`))).toBeVisible()
    // Nothing still says the old total.
    await expect(page.getByText(/\b24 (plantillas|diseños)/)).toHaveCount(0)

    // The marquee shows every template once (each card is duplicated for the loop, the copy is aria-hidden).
    expect(await page.locator('.marquee a:not([aria-hidden])').count()).toBe(total)
  })

  test('the other counters are exact and finish on their final value', async ({ page }) => {
    await page.goto('/')
    await page.getByTestId('stat-accounts').scrollIntoViewIfNeeded()
    await expect(page.getByTestId('stat-accounts').locator('[aria-hidden]')).toHaveText('0')
    await expect(page.getByTestId('stat-local').locator('[aria-hidden]')).toHaveText('100%', { timeout: 5000 })
  })

  test('unknown routes show the branded 404', async ({ page }) => {
    const response = await page.goto('/ruta-que-no-existe')
    expect(response?.status()).toBe(404)
    await expect(page.getByText('Página no encontrada')).toBeVisible()
  })

  test('legal pages are reachable from the footer', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('link', { name: 'Privacidad' }).click()
    await expect(page.getByRole('heading', { level: 1 })).toContainText('privacidad')
  })

  test('the skip link jumps to the main content', async ({ page }) => {
    await page.goto('/templates')
    await page.keyboard.press('Tab')
    await expect(page.getByRole('link', { name: 'Saltar al contenido' })).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(page).toHaveURL(/#main$/)
  })
})

test.describe('template gallery', () => {
  test('filters by profession and shows the count', async ({ page }) => {
    await page.goto('/templates')
    const count = page.getByText(/^\d+ plantillas$/)
    await expect(count).toBeVisible()
    const all = Number((await count.textContent())!.match(/\d+/)![0])
    expect(all).toBeGreaterThanOrEqual(24)

    await page.getByRole('radio', { name: 'Diseño' }).click()
    const filtered = Number((await count.textContent())!.match(/\d+/)![0])
    expect(filtered).toBeGreaterThan(0)
    expect(filtered).toBeLessThan(all)
  })

  test('chips are a keyboard radio group', async ({ page }) => {
    await page.goto('/templates')
    await page.getByRole('radio', { name: 'Todas las profesiones' }).focus()
    await page.keyboard.press('ArrowRight')
    await expect(page.getByRole('radio', { name: 'Tecnología' })).toBeChecked()
  })

  test('selecting two templates enables compare', async ({ page }) => {
    await page.goto('/templates')
    await expect(page.getByText(/^\d+ plantillas$/)).toBeVisible()
    // The toggles fade in on hover and cards slide in on load: dispatching the click avoids landing on a moving target.
    const toggles = page.getByRole('button', { name: 'Añadir a comparar' })
    await toggles.nth(0).dispatchEvent('click')
    await expect(page.getByText('1 plantilla seleccionada')).toBeVisible()
    await toggles.nth(1).dispatchEvent('click')
    await expect(page.getByText('2 plantillas seleccionadas')).toBeVisible()
    await page.getByRole('button', { name: 'Comparar', exact: true }).click()
    await expect(page.getByRole('dialog')).toBeVisible()
  })

  test('real preview mode renders templates with sample data', async ({ page }) => {
    await page.goto('/templates')
    await page.getByRole('radio', { name: 'Vista real' }).click()
    await expect(page.locator('.origin-top-left').first()).toBeVisible()
    await expect(page.getByText('Martina Sosa').or(page.getByText(/^[A-ZÁÉÍÓÚ][a-záéíóúñ]+ [A-ZÁÉÍÓÚ][a-záéíóúñ]+$/)).first()).toBeVisible()
  })
})
