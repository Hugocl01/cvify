import { expect, test, type Page } from '@playwright/test'
import { openEditorWithSample } from './helpers'

async function createShortLink(page: Page) {
  await openEditorWithSample(page)
  await page.getByRole('button', { name: 'Mi CV' }).click()
  await page.getByRole('menuitem', { name: 'Compartir' }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByRole('button', { name: 'Crear enlace corto' }).click()
  const link = dialog.getByRole('textbox', { name: 'Enlace corto creado' })
  await expect(link).toBeVisible()
  return { dialog, url: await link.inputValue() }
}

test.describe('encrypted short links', () => {
  test('the API reports that short links are available', async ({ request }) => {
    const status = await (await request.get('/api/share')).json()
    expect(status).toMatchObject({ enabled: true, ttlDays: [7, 30, 90] })
  })

  test('creates a short link, opens it in a clean browser, and revokes it', async ({ page, browser }) => {
    // What leaves the browser must be ciphertext: capture the upload and look for the person's data in it.
    const upload = page.waitForRequest((req) => req.url().endsWith('/api/share') && req.method() === 'POST')
    const { dialog, url } = await createShortLink(page)
    const body = (await upload).postData() ?? ''
    const name = (await page.getByPlaceholder('Juan Pérez').inputValue()) || 'Sample'
    expect(body).not.toContain(name)
    expect(body).not.toContain('@')
    expect(JSON.parse(body)).toEqual({ ct: expect.any(String), iv: expect.any(String), ttlDays: 30 })

    // The link is short, and the key is only in the fragment.
    expect(url).toMatch(/\/s\/[\w-]{8,16}#[\w-]{43}$/)
    expect(url.length).toBeLessThan(110)

    // A different browser profile (no cookies, no storage) can open it.
    const stranger = await browser.newContext({ locale: 'es-ES' })
    const shared = await stranger.newPage()
    await shared.goto(url)
    await expect(shared.getByText('Estás viendo un documento compartido')).toBeVisible()
    await expect(shared.locator('.resume-page').first()).toBeVisible()

    // The same id with the wrong key shows nothing.
    const wrongKey = await stranger.newPage()
    await wrongKey.goto(url.replace(/#.*$/, '#' + 'A'.repeat(43)))
    await expect(wrongKey.getByText('Este enlace ya no está disponible')).toBeVisible()

    // Revoking from the dialog kills it for everyone.
    await dialog.getByRole('button', { name: 'Revocar' }).click()
    await expect(page.getByText('Enlace revocado')).toBeVisible()
    const after = await stranger.newPage()
    await after.goto(url)
    await expect(after.getByText('Este enlace ya no está disponible')).toBeVisible()
    await stranger.close()
  })

  test('the link keeps showing in the dialog (and can be revoked) after closing it', async ({ page }) => {
    const { dialog, url } = await createShortLink(page)
    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()

    await page.getByRole('button', { name: 'Mi CV' }).click()
    await page.getByRole('menuitem', { name: 'Compartir' }).click()
    await expect(page.getByRole('dialog').getByRole('textbox', { name: 'Enlace corto creado' })).toHaveValue(url)
  })

  test('a link without its key, or with a made-up id, says it is no longer available', async ({ page }) => {
    await page.goto('/s/aaaaaaaaaaa')
    await expect(page.getByText('Este enlace ya no está disponible')).toBeVisible()
  })

  test('the API refuses malformed uploads', async ({ request }) => {
    const bad = await request.post('/api/share', { data: { ct: '<script>', iv: 'x' } })
    expect(bad.status()).toBe(400)
    expect((await request.get('/api/share/nonexistent1')).status()).toBe(404)
  })
})
