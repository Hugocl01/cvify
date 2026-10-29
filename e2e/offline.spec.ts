import { expect, test } from '@playwright/test'

test.describe('offline', () => {
  test('after one visit the main screens work without a connection', async ({ page, context }) => {
    await page.goto('/')
    // The worker caches the main screens (and their scripts) in the background after the first load.
    await expect(page.locator('html')).toHaveAttribute('data-offline-ready', 'true', { timeout: 60_000 })

    const cachedPages = await page.evaluate(async () => {
      const name = (await caches.keys()).find((key) => key.startsWith('cvify-pages'))!
      return (await (await caches.open(name)).keys()).map((request) => new URL(request.url).pathname)
    })
    expect(cachedPages).toEqual(expect.arrayContaining(['/', '/editor', '/templates', '/dashboard', '/applications', '/offline.html']))

    await context.setOffline(true)

    // /editor was never opened — only warmed. It must still load, and be served by the worker.
    const response = await page.goto('/editor')
    expect(response?.fromServiceWorker()).toBe(true)
    await page.getByRole('button', { name: 'Cargar CV de ejemplo' }).click()
    await page.getByPlaceholder('Juan Pérez').fill('Trabajando sin red')
    await expect(page.getByRole('status').filter({ hasText: 'Guardado' })).toBeVisible()

    // Edits survive a reload while still offline (IndexedDB is local).
    await page.reload()
    await expect(page.getByPlaceholder('Juan Pérez')).toHaveValue('Trabajando sin red')

    // The other screens, and the English site.
    for (const [path, text] of [['/templates', /plantilla/], ['/dashboard', 'Mis documentos'], ['/applications', 'Candidaturas']] as const) {
      await page.goto(path)
      await expect(page.getByRole('heading', { level: 1 })).toContainText(text)
    }
  })

  test('a page that was never cached shows the offline page, with a way back to the editor', async ({ page, context }) => {
    await page.goto('/')
    await expect(page.locator('html')).toHaveAttribute('data-offline-ready', 'true', { timeout: 60_000 })
    await context.setOffline(true)

    await page.goto('/pagina-que-nunca-se-guardo')
    await expect(page.getByRole('heading', { name: 'Sin conexión' })).toBeVisible()
    await page.getByRole('link', { name: 'Editor' }).click()
    await expect(page.getByRole('button', { name: 'Cargar CV de ejemplo' })).toBeVisible()
  })

  test('tells you when the connection drops and returns', async ({ page, context }) => {
    await page.goto('/')
    await expect(page.locator('html')).toHaveAttribute('data-offline-ready', 'true', { timeout: 60_000 })
    await context.setOffline(true)
    await expect(page.getByText('Sin conexión. Puedes seguir trabajando')).toBeVisible()
    await context.setOffline(false)
    await expect(page.getByText('De nuevo con conexión.')).toBeVisible()
  })
})
